#!/usr/bin/env bash
# ============================================================================
#  Perbaiki push yang ditolak karena file .github/workflows
# ----------------------------------------------------------------------------
#  GitHub menolak push yang menyentuh .github/workflows/ bila token Anda
#  tidak punya scope "workflow".
#
#  Skrip ini membatalkan commit yang memuat file workflow itu (perubahan
#  lain di commit tersebut TETAP disimpan), sehingga push bisa lewat
#  dengan token yang ada sekarang.
#
#  Jalankan dari dalam folder frontend/:
#      bash perbaiki-push.sh
# ============================================================================

set -uo pipefail

HI='\033[1;36m'; OK='\033[1;32m'; WARN='\033[1;33m'; ERR='\033[1;31m'; NC='\033[0m'
info() { printf "${HI}▸ %s${NC}\n" "$1"; }
ok()   { printf "${OK}✔ %s${NC}\n" "$1"; }
warn() { printf "${WARN}! %s${NC}\n" "$1"; }
die()  { printf "${ERR}✘ %s${NC}\n" "$1"; exit 1; }

[ -f "index.html" ] || die "Jalankan skrip ini DARI DALAM folder frontend/."
[ -d .git ] || die "Folder ini bukan repo Git. Jalankan dari folder frontend/."

echo
info "Memeriksa commit yang belum terkirim…"

AHEAD="$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)"
info "Commit lokal yang belum di-push: $AHEAD"

if [ "$AHEAD" = "0" ]; then
  ok "Tidak ada commit tertunda. Coba jalankan: bash push-github.sh"
  echo
  exit 0
fi

# cari commit yang memuat file workflow (deteksi via ls-tree, lebih andal
# daripada --name-only yang tidak selalu mencetak nama file)
ADA_WORKFLOW=false
if git ls-tree -r --name-only HEAD 2>/dev/null | grep -q "^\.github/workflows/"; then
  ADA_WORKFLOW=true
fi

if [ "$ADA_WORKFLOW" = false ]; then
  warn "Tidak ada file .github/workflows di commit tertunda."
  warn "Berarti penyebab push gagal bukan scope workflow."
  echo
  printf "  Jalankan saja:  bash push-github.sh\n"
  printf "  Lalu kirimkan pesan error lengkapnya kalau masih gagal.\n"
  echo
  exit 0
fi

echo
warn "Ditemukan file .github/workflows/ pada commit yang belum terkirim:"
git log origin/main..HEAD --name-only --format="    %h %s" 2>/dev/null | grep -vE "^\s*$" | head -12 | sed 's/^/  /'

echo
info "Rencana:"
printf "  1. Batalkan commit terakhir yang memuat workflow (file tetap ada di disk)\n"
printf "  2. Push ulang — perubahan lain (push-github.sh dll) tetap ikut\n"
printf "  3. Aktifkan Pages lewat Settings > Pages (mode 'Deploy from a branch')\n"
echo
warn "File .github/workflows/deploy-pages.yml akan DIPINDAHKAN ke luar repo,"
warn "supaya tidak ikut ter-push. Bisa dikembalikan kapan saja."
echo
read -rp "Lanjutkan? (y/N) " jawab
case "$jawab" in [yY]*) ;; *) die "Dibatalkan. Tidak ada yang diubah." ;; esac

echo
# simpan file workflow ke luar repo
if [ -f ".github/workflows/deploy-pages.yml" ]; then
  mkdir -p "../_workflow_cadangan/.github/workflows"
  cp ".github/workflows/deploy-pages.yml" "../_workflow_cadangan/.github/workflows/deploy-pages.yml"
  ok "Cadangan workflow: ../_workflow_cadangan/"
fi

# batalkan commit yang memuat workflow (soft agar perubahan lain tetap)
info "Membatalkan commit terakhir…"
git reset --soft HEAD~1 || die "Gagal reset. Mungkin hanya ada 1 commit — kirim pesan error ke Claude."

# keluarkan file workflow dari staging DAN dari index Git, lalu dari disk
git rm -r --cached --ignore-unmatch .github 2>/dev/null \
  || git restore --staged .github 2>/dev/null \
  || git reset HEAD .github 2>/dev/null || true
rm -rf .github
ok "File workflow dikeluarkan dari commit."

# tambahkan ke .gitignore supaya tidak ikut lagi
if ! grep -q "^\.github/" .gitignore 2>/dev/null; then
  printf '\n# workflow Actions tidak dipakai (Pages aktif lewat branch)\n.github/\n' >> .gitignore
  ok ".github/ ditambahkan ke .gitignore"
fi

echo
info "Commit ulang tanpa file workflow…"
git add -A
if git diff --cached --quiet; then
  warn "Tidak ada perubahan tersisa untuk di-commit."
else
  git commit -q -m "Update Our Tools"
  ok "Commit baru: $(git log -1 --format='%h %s')"
fi

echo
info "Status akhir:"
git status -sb
echo
ok "Siap di-push. Jalankan:"
printf "    bash push-github.sh\n"
echo
printf "${HI}Setelah push berhasil:${NC}\n"
printf "  1. Buka Settings > Pages\n"
printf "  2. Source = Deploy from a branch  (BUKAN GitHub Actions)\n"
printf "  3. Branch = main, folder = / (root) > Save\n"
printf "  4. Tunggu 1–2 menit lalu buka:\n"
REMOTE_URL_NOW="$(git remote get-url origin 2>/dev/null || echo '')"
if [[ "$REMOTE_URL_NOW" =~ github.com[:/]([^/]+)/([^/.]+) ]]; then
  printf "     https://%s.github.io/%s/\n" "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}"
fi
echo
printf "  Kalau nanti ingin memakai workflow lagi (butuh token ber-scope\n"
printf "  'workflow'), salin kembali dari ../_workflow_cadangan/\n"
echo
