/** URL logo: hasil unggahan di Pengaturan, atau logo bawaan /logo.png (SMK Mamba'ul Ulum Mojokerto). */
export function logoUrl(s) {
  return s?.logo_url || s?.ada_logo ? `/api/logo?v=${new Date(s.updated_at || 0).getTime()}` : "/logo.png";
}
