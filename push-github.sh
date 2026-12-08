#!/usr/bin/env bash
# ============================================================================
#  Our Tools — Push ke GitHub Pages
# ----------------------------------------------------------------------------
#  Jalankan dari dalam folder frontend/:
#      bash push-github.sh
#
#  Perintahnya SAMA untuk pertama kali maupun untuk update berikutnya.
#  Skrip mendeteksi sendiri apakah repo & remote sudah ada:
#    · belum ada  → tanya username/repo, buat repo, push pertama
#    · sudah ada  → langsung commit perubahan & push (tanpa tanya apa pun)
#
#  Kredensial tidak disimpan. Saat push, Git meminta username +
#  Personal Access Token GitHub Anda.
# ============================================================================

set -euo pipefail

# ---------- warna ----------
HI='\033[1;36m'; OK='\033[1;32m'; WARN='\033[1;33m'; ERR='\033[1;31m'; NC='\033[0m'
info() { printf "${HI}▸ %s${NC}\n" "$1"; }
ok()   { printf "${OK}✔ %s${NC}\n" "$1"; }
warn() { printf "${WARN}! %s${NC}\n" "$1"; }
die()  { printf "${ERR}✘ %s${NC}\n" "$1"; exit 1; }

# ---------- pastikan di folder yang benar ----------
[ -f "index.html" ] || die "Jalankan skrip ini DARI DALAM folder frontend/ (index.html tidak ditemukan)."
[ -f "js/config.js" ] || die "js/config.js tidak ditemukan. Folder ini bukan folder frontend Our Tools."

info "Folder: $(pwd)"

# ---------- deteksi: pertama kali atau update? ----------
SUDAH_ADA_REPO=false
SUDAH_ADA_REMOTE=false

[ -d .git ] && SUDAH_ADA_REPO=true
if [ "$SUDAH_ADA_REPO" = true ] && git remote get-url origin >/dev/null 2>&1; then
  SUDAH_ADA_REMOTE=true
fi

# ---------- cek API_URL sudah diisi ----------
if grep -qE "API_URL:\s*''" js/config.js; then
  warn "API_URL di js/config.js masih KOSONG."
  warn "Aplikasi akan gagal login sampai URL /exec dari Apps Script diisi."
  echo
  read -rp "Lanjutkan tetap push? (y/N) " jawab
  case "$jawab" in [yY]*) ;; *) die "Dibatalkan. Isi dulu API_URL di js/config.js." ;; esac
else
  ok "API_URL sudah diisi."
fi

# ---------- identitas git ----------
if [ -z "$(git config --global user.name || true)" ]; then
  echo
  info "Identitas Git belum diset."
  read -rp "Nama untuk commit (mis. Haris): " GIT_NAME
  [ -n "$GIT_NAME" ] || die "Nama tidak boleh kosong."
  git config --global user.name "$GIT_NAME"
fi

if [ -z "$(git config --global user.email || true)" ]; then
  read -rp "Email GitHub Anda: " GIT_EMAIL
  [ -n "$GIT_EMAIL" ] || die "Email tidak boleh kosong."
  git config --global user.email "$GIT_EMAIL"
fi

GIT_NAME="$(git config --global user.name)"
GIT_EMAIL="$(git config --global user.email)"
ok "Commit sebagai: $GIT_NAME <$GIT_EMAIL>"

# ---------- siapkan repo ----------
echo
if [ "$SUDAH_ADA_REPO" = true ]; then
  ok "Repo Git sudah ada di folder ini."
else
  info "Membuat repo Git baru…"
  git init -q
  git symbolic-ref HEAD refs/heads/main
  ok "Repo dibuat (branch: main)."
fi

git symbolic-ref HEAD refs/heads/main 2>/dev/null || git checkout -q -b main 2>/dev/null || true

if [ ! -f .gitignore ]; then
  printf '.DS_Store\nThumbs.db\n.vscode/\n.idea/\n*.log\n' > .gitignore
  ok ".gitignore dibuat."
fi

# ---------- tentukan remote ----------
echo
if [ -n "${OURTOOLS_REMOTE:-}" ]; then
  REMOTE_URL="$OURTOOLS_REMOTE"
  info "Memakai remote dari \$OURTOOLS_REMOTE: $REMOTE_URL"
elif [ "$SUDAH_ADA_REMOTE" = true ]; then
  REMOTE_URL="$(git remote get-url origin)"
  ok "Memakai remote yang sudah ada: $REMOTE_URL"
else
  DEFAULT_USER="$(echo "$GIT_EMAIL" | cut -d@ -f1)"
  read -rp "Username GitHub [${DEFAULT_USER}]: " GH_USER
  GH_USER="${GH_USER:-$DEFAULT_USER}"
  [ -n "$GH_USER" ] || die "Username tidak boleh kosong."

  read -rp "Nama repository [our-tools]: " REPO
  REPO="${REPO:-our-tools}"
  [ -n "$REPO" ] || die "Nama repository tidak boleh kosong."

  REMOTE_URL="https://github.com/${GH_USER}/${REPO}.git"
fi

if git remote get-url origin >/dev/null 2>&1; then
  LAMA="$(git remote get-url origin)"
  [ "$LAMA" != "$REMOTE_URL" ] && git remote set-url origin "$REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
fi
ok "Remote: $REMOTE_URL"

# ---------- sinkronkan dengan remote dulu ----------
# Mencegah push ditolak bila ada commit di GitHub yang belum ada di lokal
# (mis. karena Anda mengedit file langsung lewat web GitHub).
echo
info "Memeriksa keselarasan dengan GitHub…"

if timeout 25 git fetch origin >/dev/null 2>&1; then
  BEHIND="$(git rev-list --count HEAD..origin/main 2>/dev/null || echo 0)"
  AHEAD="$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)"

  if [ "$BEHIND" -gt 0 ]; then
    warn "GitHub punya $BEHIND commit yang belum ada di folder Anda:"
    git log HEAD..origin/main --oneline 2>/dev/null | sed 's/^/    /'
    echo
    info "Menggabungkan otomatis (rebase)…"

    if git -c user.name="$GIT_NAME" -c user.email="$GIT_EMAIL" \
         pull --rebase --autostash origin main >/dev/null 2>&1; then
      ok "Berhasil digabungkan."
      AHEAD="$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)"
    else
      # rebase gagal (bentrok isi) → batalkan, coba merge biasa
      git rebase --abort >/dev/null 2>&1 || true
      warn "Rebase otomatis gagal (ada file yang bentrok)."
      echo
      printf "${HI}Perlu diselesaikan manual:${NC}\n"
      printf "    git pull --no-rebase origin main\n"
      printf "    # perbaiki file yang bertanda <<<<<<< lalu:\n"
      printf "    git add -A && git commit\n"
      printf "    bash push-github.sh\n"
      echo
      exit 1
    fi
  elif [ "$AHEAD" -eq 0 ]; then
    ok "Sudah selaras dengan GitHub."
  else
    ok "Siap kirim $AHEAD commit baru."
  fi
else
  warn "Tidak bisa menghubungi GitHub (offline?). Push akan dicoba langsung."
fi

# ---------- tangkap status sebelum stage ----------
SEBELUM_COMMIT="$(git rev-list --count HEAD 2>/dev/null || echo 0)"

# ---------- stage ----------
echo
info "Memeriksa perubahan…"
git add -A

# ---------- tentukan apakah ada perubahan ----------
if git diff --cached --quiet; then
  ADA_PERUBAHAN=false
  warn "Tidak ada perubahan file untuk di-commit."
else
  ADA_PERUBAHAN=true

  echo
  info "Perubahan yang akan dikirim:"
  git diff --cached --stat | sed 's/^/    /'
  echo

  # Naikkan versi service worker HANYA saat update, supaya browser pengguna
  # mau mengambil file baru. Tidak dilakukan pada push pertama.
  if [ "$SUDAH_ADA_REMOTE" = true ] && [ -f sw.js ]; then
    VER_LAMA="$(grep -o "var VERSION = '[^']*'" sw.js | head -1 | sed "s/var VERSION = '//;s/'//")"
    if [ -n "$VER_LAMA" ]; then
      # ambil angka patch terakhir, mis. ourtools-v1.0.0 -> 0
      PATCH="$(echo "$VER_LAMA" | sed -E 's/.*\.([0-9]+)$/\1/')"
      if echo "$PATCH" | grep -qE '^[0-9]+$'; then
        PATCH_BARU=$((PATCH + 1))
        VER_BARU="$(echo "$VER_LAMA" | sed -E "s/\.[0-9]+$/.$PATCH_BARU/")"
        if [ "$VER_LAMA" != "$VER_BARU" ]; then
          sed -i "s|var VERSION = '[^']*'|var VERSION = '$VER_BARU'|" sw.js
          git add sw.js
          ok "Versi service worker naik: $VER_LAMA → $VER_BARU"
        fi
      fi
    fi
  fi

  PESAN="${1:-}"
  if [ -z "$PESAN" ]; then
    read -rp "Pesan commit [Update Our Tools]: " PESAN
    PESAN="${PESAN:-Update Our Tools}"
  fi

  git commit -q -m "$PESAN"
  ok "Commit dibuat: $PESAN"
fi

# ---------- push ----------
echo
warn "Push akan meminta kredensial GitHub (username + Personal Access Token)."
warn "Password akun TIDAK berlaku. Buat token di:"
warn "  GitHub → Settings → Developer settings → Personal access tokens"
warn "  → Tokens (classic) → Generate new token → centang scope 'repo'"
echo
read -rp "Siap push sekarang? (y/N) " siap
case "$siap" in
  [yY]*) ;;
  *) warn "Dibatalkan. Jalankan lagi kapan saja dengan: bash push-github.sh"; exit 0 ;;
esac

echo
PUSH_LOG="$(mktemp)"
if git push -u origin main 2>&1 | tee "$PUSH_LOG"; then
  rm -f "$PUSH_LOG"
  echo
  if [ "$ADA_PERUBAHAN" = true ]; then
    ok "Update berhasil dikirim ke GitHub!"
  else
    ok "Tidak ada perubahan baru, tapi repo sudah sinkron."
  fi

  echo
  printf "${HI}Yang terjadi sekarang:${NC}\n"
  printf "  · GitHub Pages membangun ulang otomatis (±1–2 menit)\n"

  if [ -n "${GH_USER:-}" ] && [ -n "${REPO:-}" ]; then
    printf "  · Buka: https://%s.github.io/%s/\n" "$GH_USER" "$REPO"
  elif [[ "$REMOTE_URL" =~ github.com[:/]([^/]+)/([^/.]+) ]]; then
    printf "  · Buka: https://%s.github.io/%s/\n" "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}"
  fi

  echo
  printf "${HI}Kalau perubahan belum terlihat di browser:${NC}\n"
  printf "  · Tekan Ctrl+Shift+R (Windows) atau Cmd+Shift+R (Mac)\n"
  printf "  · Versi service worker sudah dinaikkan otomatis oleh skrip ini\n"
  echo
  printf "  Login: 'trial' / 'trial'\n"
else
  echo
  ERRTXT="$(cat "$PUSH_LOG")"
  rm -f "$PUSH_LOG"

  printf "${ERR}Push ditolak GitHub.${NC}\n"
  echo

  if echo "$ERRTXT" | grep -qE "workflow|refusing to allow|without .workflow. scope"; then
    printf "${HI}Penyebab: token tidak punya izin Workflows.${NC}\n"
    echo
    printf "  Commit ini menambah file di .github/workflows/, dan GitHub\n"
    printf "  menolak push semacam itu bila token tidak punya scope 'workflow'.\n"
    echo
    printf "${HI}Cara 1 — perbarui token (disarankan):${NC}\n"
    printf "  Buka: https://github.com/settings/tokens\n"
    printf "  · Klik token yang Anda pakai (atau buat baru)\n"
    printf "  · Centang scope:  repo   +   workflow\n"
    printf "  · Simpan, lalu jalankan skrip ini lagi\n"
    echo
    printf "${HI}Cara 2 — tanpa file workflow:${NC}\n"
    printf "  Pakai mode 'Deploy from a branch' saja, tanpa Actions:\n"
    printf "    1. Buka Settings > Pages\n"
    printf "    2. Source = Deploy from a branch\n"
    printf "    3. Branch = main, folder = / (root) > Save\n"
    printf "  Lalu batalkan commit workflow ini:\n"
    printf "    git reset --hard HEAD~1\n"
    printf "    bash push-github.sh\n"
    echo
    printf "${HI}Cara 3 — kirim workflow lewat browser:${NC}\n"
    printf "  Buka repo > Add file > Upload files, unggah\n"
    printf "  .github/workflows/deploy-pages.yml lewat web (tidak butuh token).\n"
  elif echo "$ERRTXT" | grep -qE "Authentication failed|Invalid username or password|403"; then
    printf "${HI}Penyebab: autentikasi gagal.${NC}\n"
    echo
    printf "  · Password akun GitHub TIDAK berlaku untuk Git.\n"
    printf "  · Gunakan Personal Access Token (PAT):\n"
    printf "      https://github.com/settings/tokens\n"
    printf "      Generate new token (classic) > centang 'repo' + 'workflow'\n"
    printf "  · Saat diminta password, tempel token tersebut.\n"
  elif echo "$ERRTXT" | grep -qE "non-fast-forward|fetch first|rejected"; then
    printf "${HI}Penyebab: remote punya commit yang belum ada di lokal.${NC}\n"
    echo
    printf "  Tarik dulu, lalu push lagi:\n"
    printf "    git pull --rebase origin main\n"
    printf "    bash push-github.sh\n"
  elif echo "$ERRTXT" | grep -qE "not found|does not appear to be a git|Repository not found"; then
    printf "${HI}Penyebab: repo tidak ditemukan atau nama salah.${NC}\n"
    echo
    printf "  Periksa remote saat ini:\n"
    printf "    git remote -v\n"
    printf "  Buat repo 'our-tools' di GitHub (kosong, tanpa README) lalu ulangi.\n"
  else
    printf "${HI}Penyebab belum dikenali.${NC} Pesan asli dari Git:\n\n"
    printf "%s\n" "$ERRTXT" | tail -20 | sed 's/^/    /'
    echo
    printf "  Kirimkan pesan di atas untuk bantuan lebih lanjut.\n"
  fi

  exit 1
fi
