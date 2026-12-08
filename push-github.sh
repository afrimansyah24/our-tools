#!/usr/bin/env bash
# ============================================================================
#  Our Tools — Push ke GitHub Pages
# ----------------------------------------------------------------------------
#  Jalankan dari dalam folder frontend/:
#      bash push-github.sh
#
#  Skrip ini TIDAK menyimpan kredensial. Saat push, Git akan meminta
#  username dan Personal Access Token GitHub Anda.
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
echo
info "Memeriksa identitas Git…"

GIT_NAME="$(git config --global user.name  || true)"
GIT_EMAIL="$(git config --global user.email || true)"

if [ -z "$GIT_NAME" ]; then
  read -rp "Nama untuk commit (mis. Haris): " GIT_NAME
  [ -n "$GIT_NAME" ] || die "Nama tidak boleh kosong."
  git config --global user.name "$GIT_NAME"
fi

if [ -z "$GIT_EMAIL" ]; then
  read -rp "Email GitHub Anda: " GIT_EMAIL
  [ -n "$GIT_EMAIL" ] || die "Email tidak boleh kosong."
  git config --global user.email "$GIT_EMAIL"
fi

ok "Commit sebagai: $GIT_NAME <$GIT_EMAIL>"

# ---------- username & nama repo ----------
echo
# override lewat environment, berguna untuk SSH atau pengujian
if [ -n "${OURTOOLS_REMOTE:-}" ]; then
  REMOTE_URL="$OURTOOLS_REMOTE"
  info "Memakai remote dari \$OURTOOLS_REMOTE: $REMOTE_URL"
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

# ---------- init repo bersih ----------
echo
if [ -d .git ]; then
  ok "Repo Git sudah ada di folder ini."
else
  info "Membuat repo Git baru…"
  git init -q
  git symbolic-ref HEAD refs/heads/main
  ok "Repo dibuat (branch: main)."
fi

# pastikan branch main
git symbolic-ref HEAD refs/heads/main 2>/dev/null || git checkout -q -b main 2>/dev/null || true

# ---------- .gitignore minimal kalau belum ada ----------
if [ ! -f .gitignore ]; then
  printf '.DS_Store\nThumbs.db\n.vscode/\n.idea/\n*.log\n' > .gitignore
  ok ".gitignore dibuat."
fi

# ---------- stage & commit ----------
echo
info "Menambahkan file…"
git add -A

if git diff --cached --quiet; then
  warn "Tidak ada perubahan untuk di-commit."
else
  git commit -q -m "Our Tools — aplikasi manajemen gudang & peminjaman alat

Frontend statis untuk GitHub Pages: dashboard manajemen, peminjaman
dengan scanner barcode, pengembalian, dan cetak label stiker."
  ok "Commit dibuat."
fi

# ---------- remote ----------
echo
if git remote get-url origin >/dev/null 2>&1; then
  LAMA="$(git remote get-url origin)"
  if [ "$LAMA" != "$REMOTE_URL" ]; then
    ok "Remote origin lama: $LAMA"
    git remote set-url origin "$REMOTE_URL"
  fi
else
  git remote add origin "$REMOTE_URL"
fi
ok "Remote: $REMOTE_URL"

# ---------- ringkasan isi ----------
echo
info "File yang akan diunggah:"
git ls-files | sed 's/^/    /'
echo
printf "  Total: %s file\n" "$(git ls-files | wc -l | tr -d ' ')"

# ---------- push ----------
echo
warn "Push akan meminta kredensial GitHub."
warn "Password akun TIDAK berlaku. Gunakan Personal Access Token (PAT):"
warn "  GitHub → Settings → Developer settings → Personal access tokens"
warn "  → Tokens (classic) → Generate new token → centang scope 'repo'"
echo
read -rp "Siap push sekarang? (y/N) " siap
case "$siap" in
  [yY]*) ;;
  *) warn "Dibatalkan. Jalankan lagi kapan saja dengan: bash push-github.sh"; exit 0 ;;
esac

echo
if git push -u origin main; then
  echo
  ok "Berhasil di-push!"
  echo
  printf "${HI}Langkah berikutnya:${NC}\n"

  if [ -n "${GH_USER:-}" ] && [ -n "${REPO:-}" ]; then
    printf "  1. Buka https://github.com/%s/%s/settings/pages\n" "$GH_USER" "$REPO"
    printf "  2. Source = Deploy from a branch\n"
    printf "  3. Branch = main, folder = / (root), lalu Save\n"
    printf "  4. Tunggu 1–2 menit, buka: https://%s.github.io/%s/\n" "$GH_USER" "$REPO"
  else
    printf "  1. Buka repo > Settings > Pages\n"
    printf "  2. Source = Deploy from a branch\n"
    printf "  3. Branch = main, folder = / (root), lalu Save\n"
  fi

  echo
  printf "  Login dengan akun 'trial' / 'trial'\n"
else
  echo
  die "Push gagal. Periksa pesan di atas (biasanya token salah atau repo belum dibuat)."
fi
