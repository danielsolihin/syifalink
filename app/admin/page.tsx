// app/admin/page.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import styles from './admin.module.css';
import { 
  Package, 
  DollarSign, 
  PlusCircle, 
  Printer, 
  Layers, 
  Edit, 
  Trash2, 
  X, 
  LogOut, 
  Users, 
  Stethoscope, 
  UserCheck, 
  History, 
  Film, 
  Volume2, 
  Calendar, 
  TrendingUp, 
  DoorOpen, 
  Radio,
  Sparkles,
  RefreshCw,
  Archive,
  ShoppingBag,
  Barcode
} from 'lucide-react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

interface BahanPenawar {
  id: string;
  nama_item: string;
  kategori: string;
  harga: number;
  stok_semasa: number;
  tahap_amaran: number;
}

interface Pesakit {
  id: string;
  nama: string;
  no_ic: string;
  no_telefon: string;
  alamat?: string;
  created_at: string;
}

interface Perawat {
  id: string;
  nama: string;
  no_bilik: string;
  no_ic?: string;
  no_telefon?: string;
  kelayakan?: string;
  bidang_khusus?: string;
  tarikh_mula?: string;
  lesen_kkm?: string;
  status_lesen?: string;
  tarikh_tamat_lesen?: string;
  no_kad_perawat?: string;
  status_aktif: boolean;
}

interface AdminProfil {
  id: string;
  nama: string;
  email: string;
  peranan: 'super_admin' | 'admin_pesakit' | 'admin_kewangan_inventori';
  created_at?: string;
}

interface VideoTV {
  id: string;
  tajuk: string;
  url_video: string;
  jenis: 'youtube' | 'mp4';
  loop_tunggal: boolean;
  kelantangan_audio: number;
  status_aktif: boolean;
  created_at: string;
}

interface BilikRawatanAdmin {
  id: number;
  nama_bilik: string;
  perawat_semasa_id: string | null;
  sesi: string | null;
  status: string;
  status_aktif: boolean;
  perawat?: { nama: string };
}

interface ItemTickerAdmin {
  id: string;
  teks_arab?: string | null;
  teks_maksud: string;
  rujukan?: string | null;
  kategori?: string;
  turutan?: number;
  status_aktif: boolean;
  created_at?: string;
}

interface ReaksiRuqyahAdmin {
  id: string;
  nama_reaksi: string;
  keterangan?: string | null;
  status_aktif: boolean;
  turutan?: number;
  created_at?: string;
}

// ============================================================================
// PENJANA BARCODE CODE-128B ASLI (UNTUK LASER USB SCANNER 1D)
// ============================================================================
const CODE128_PATTERNS = [
  '11011001100','11001101100','11001100110','10010011000','10010001100',
  '10001001100','10011001000','10011000100','10001100100','11001001000',
  '11001000100','11000100100','10110011100','10011011100','10011001110',
  '10111001100','10011101100','10011100110','11001110010','11001011100',
  '11001001110','11011100100','11001110100','11101101110','11101001100',
  '11100101100','11100100110','11101100100','11100110100','11100110010',
  '11011011000','11011000110','11000110110','10100011000','10001011000',
  '10001000110','10110001000','10001101000','10001100010','11010001000',
  '11000101000','11000100010','10110111000','10110001110','10001101110',
  '10111011000','10111000110','10001110110','11101110110','11010001110',
  '11000101110','11011101000','11011100010','11011101110','11101011000',
  '11101000110','11100010110','11101101000','11101100010','11100011010',
  '11101111010','11001000010','11110001010','10100110000','10100001100',
  '10010110000','10010000110','10000101100','10000100110','10110010000',
  '10110000100','10011010000','10011000010','10000110100','10000110010',
  '11000010010','11001010000','11110111010','11000010100','10001111010',
  '10100111100','10010111100','10010011110','10111100100','10011110100',
  '10011110010','11110100100','11110010100','11110010010','11011011110',
  '11011110110','11110110110','10101111000','10100011110','10001011110',
  '10111101000','10111100010','11110101000','11110100010','10111011110',
  '10111101110','11101011110','11110101110','11010000100','11010010000',
  '11010011100','1100011101011'
];

function janaBitCode128B(teks: string): string {
  const bersih = teks.replace(/[^\x20-\x7E]/g, '').trim() || 'MM-001';
  let jumlahChecksum = 104; // Start Code B
  let bit = CODE128_PATTERNS[104];

  for (let i = 0; i < bersih.length; i++) {
    const nilai = bersih.charCodeAt(i) - 32;
    bit += CODE128_PATTERNS[nilai];
    jumlahChecksum += nilai * (i + 1);
  }

  const indeksChecksum = jumlahChecksum % 103;
  bit += CODE128_PATTERNS[indeksChecksum];
  bit += CODE128_PATTERNS[106]; // Stop pattern
  return bit;
}

function KomponenSvgBarcode({ kod, tinggi = 36 }: { kod: string; tinggi?: number }) {
  const bit = janaBitCode128B(kod);
  const zonSenyap = 10;
  const lebarPenuh = bit.length + zonSenyap * 2;

  return (
    <svg
      viewBox={`0 0 ${lebarPenuh} ${tinggi}`}
      style={{ width: '100%', maxWidth: '175px', height: `${tinggi}px`, display: 'block', margin: '0 auto' }}
      preserveAspectRatio="none"
    >
      <rect x="0" y="0" width={lebarPenuh} height={tinggi} fill="#ffffff" />
      {bit.split('').map((b, idx) =>
        b === '1' ? (
          <rect key={idx} x={zonSenyap + idx} y={0} width={1} height={tinggi} fill="#000000" />
        ) : null
      )}
    </svg>
  );
}

export default function PapanPemukaAdmin() {
  const router = useRouter();
  const [sedangSemakSesi, setSedangSemakSesi] = useState(true);
  const [profilAdmin, setProfilAdmin] = useState<AdminProfil | null>(null);

  // Tab Utama
  const [tabAktif, setTabAktif] = useState<string>('kewangan');
  const [subTabInventori, setSubTabInventori] = useState<'baki' | 'masuk' | 'keluar' | 'semua'>('baki');

  // Helper Penukaran Tarikh Waktu Malaysia (GMT+8)
  const formatTarikhMY = (input?: string | Date): string => {
    const d = input ? new Date(input) : new Date();
    if (isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kuala_Lumpur',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(d);
  };

  const tarikhHariIni = formatTarikhMY();
  const tahunSemasa = tarikhHariIni.slice(0, 4);

  // Penapis & Data Kewangan Dinamik
  const [tempohKewanganPilihan, setTempohKewanganPilihan] = useState<'hari' | 'minggu' | 'bulan' | 'tahun' | 'total'>('hari');
  const [tahunKewanganPilihan, setTahunKewanganPilihan] = useState<string>(tahunSemasa);
  const [semuaTransaksiMasuk, setSemuaTransaksiMasuk] = useState<any[]>([]);

  // Data Inventori
  const [senaraiBahan, setSenaraiBahan] = useState<BahanPenawar[]>([]);
  const [senaraiLog, setSenaraiLog] = useState<any[]>([]);
  const [bahanPilihanId, setBahanPilihanId] = useState('');
  const [kuantitiTambah, setKuantitiTambah] = useState('');
  const [catatanStok, setCatatanStok] = useState('');
  const [selectedBahan, setSelectedBahan] = useState<string[]>([]);

  // State Cetakan Pelekat QR / Barcode Produk Minimart
  const [itemLabelBarcode, setItemLabelBarcode] = useState<{ item: BahanPenawar; kod: string } | null>(null);
  const [bilanganLabelCetak, setBilanganLabelCetak] = useState<number>(24);
  const [modKertasLabel, setModKertasLabel] = useState<'a4_grid' | 'thermal_40x30'>('a4_grid');
  const [jenisKodLabel, setJenisKodLabel] = useState<'qr' | 'barcode'>('qr');

  // Data Pesakit, Carian & Halaman (Pagination)
  const [senaraiPesakit, setSenaraiPesakit] = useState<Pesakit[]>([]);
  const [carianPesakit, setCarianPesakit] = useState('');
  const [halamanPesakit, setHalamanPesakit] = useState<number>(1);
  const [pesakitDiedit, setPesakitDiedit] = useState<Pesakit | null>(null);
  const [pesakitGarisMasa, setPesakitGarisMasa] = useState<any | null>(null);
  const [sejarahSesi, setSejarahSesi] = useState<any[]>([]);
  const [selectedPesakit, setSelectedPesakit] = useState<string[]>([]);

  // Data Portfolio Perawat
  const [senaraiPerawat, setSenaraiPerawat] = useState<Perawat[]>([]);
  const [bukaModalPerawat, setBukaModalPerawat] = useState(false);
  const [perawatDiedit, setPerawatDiedit] = useState<Perawat | null>(null);
  const [selectedPerawat, setSelectedPerawat] = useState<string[]>([]);

  // Data Kawalan Bilik Rawatan
  const [senaraiBilik, setSenaraiBilik] = useState<BilikRawatanAdmin[]>([]);
  const [bukaModalBilik, setBukaModalBilik] = useState(false);
  const [bilikDiedit, setBilikDiedit] = useState<BilikRawatanAdmin | null>(null);
  const [formNamaBilik, setFormNamaBilik] = useState('');
  const [selectedBilik, setSelectedBilik] = useState<number[]>([]);

  // Data Pengurusan Reaksi Ruqyah (CRUD)
  const [senaraiReaksi, setSenaraiReaksi] = useState<ReaksiRuqyahAdmin[]>([]);
  const [bukaModalReaksi, setBukaModalReaksi] = useState(false);
  const [reaksiDiedit, setReaksiDiedit] = useState<ReaksiRuqyahAdmin | null>(null);
  const [formNamaReaksi, setFormNamaReaksi] = useState('');
  const [formKeteranganReaksi, setFormKeteranganReaksi] = useState('');
  const [selectedReaksi, setSelectedReaksi] = useState<string[]>([]);

  // Data Siaran Video TV, Pilihan Templat Skrin TV & Polisi Mod Penawar
  const [senaraiVideo, setSenaraiVideo] = useState<VideoTV[]>([]);
  const [bukaModalVideo, setBukaModalVideo] = useState(false);
  const [videoDiedit, setVideoDiedit] = useState<VideoTV | null>(null);
  const [formTajukVideo, setFormTajukVideo] = useState('');
  const [formUrlVideo, setFormUrlVideo] = useState('');
  const [formJenisVideo, setFormJenisVideo] = useState<'youtube' | 'mp4'>('youtube');
  const [formLoopVideo, setFormLoopVideo] = useState(false);
  const [formKelantangan, setFormKelantangan] = useState(20);
  const [selectedVideo, setSelectedVideo] = useState<string[]>([]);
  const [templateTVAktif, setTemplateTVAktif] = useState<'klinik_klasik' | 'klinik_media' | 'klinik_puncak'>('klinik_klasik');
  const [modPenawarAktif, setModPenawarAktif] = useState<'minimart' | 'konsol'>('konsol');

  // Data Siaran Ticker TV
  const [senaraiTicker, setSenaraiTicker] = useState<ItemTickerAdmin[]>([]);
  const [bukaModalTicker, setBukaModalTicker] = useState(false);
  const [tickerDiedit, setTickerDiedit] = useState<ItemTickerAdmin | null>(null);
  const [formTeksArab, setFormTeksArab] = useState('');
  const [formTeksMaksud, setFormTeksMaksud] = useState('');
  const [formRujukan, setFormRujukan] = useState('');
  const [formKategoriTicker, setFormKategoriTicker] = useState('makluman');
  const [formTurutanTicker, setFormTurutanTicker] = useState('1');

  // Data Lantikan Admin
  const [senaraiSemuaAdmin, setSenaraiSemuaAdmin] = useState<AdminProfil[]>([]);
  const [bukaModalAdmin, setBukaModalAdmin] = useState(false);
  const [adminNama, setAdminNama] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPeranan, setAdminPeranan] = useState<'admin_pesakit' | 'admin_kewangan_inventori'>('admin_pesakit');
  const [selectedAdmin, setSelectedAdmin] = useState<string[]>([]);

  // Modal State CRUD Inventori
  const [bukaModalTambahBahan, setBukaModalTambahBahan] = useState(false);
  const [itemDiedit, setItemDiedit] = useState<BahanPenawar | null>(null);
  const [formNama, setFormNama] = useState('');
  const [formKategori, setFormKategori] = useState('penawar');
  const [formHarga, setFormHarga] = useState('');
  const [formStokAwal, setFormStokAwal] = useState('');
  const [formTahapAmaran, setFormTahapAmaran] = useState('10');

  const [memproses, setMemproses] = useState(false);

  // Hanya guna ruangan kategori sebagai barcode jika ia nombor barcode sebenar (6-14 digit, cth: 9556123456)
  // Jika kategori ialah perkataan biasa seperti 'Air', 'Minyak', 'Penawar' -> guna kod unik MM-001, MM-002...
  const dapatkanKodImbasanProduk = (b: BahanPenawar, idx: number): string => {
    const kat = (b.kategori || '').trim();
    if (/^\d{6,14}$/.test(kat)) {
      return kat;
    }
    return `MM-${String(idx + 1).padStart(3, '0')}`;
  };

  // Jana URL penuh supaya kamera biasa telefon pintar terus buka /minimart & masukkan produk ke bakul secara automatik
  const dapatkanNilaiQRProduk = (kod: string): string => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/minimart?add=${encodeURIComponent(kod)}`;
    }
    return kod;
  };

  // Helper Paparan Nama Pelanggan (Kenal Pasti Resit Minimart MM-...)
  const dapatkanNamaPelangganTrx = (trx: any): string => {
    if (trx.pesakit?.nama) return trx.pesakit.nama;
    if (String(trx.no_resit || '').startsWith('MM-')) return 'Minimart Koperasi (Layan Diri)';
    return 'Pesakit Am';
  };

  // 1. Semakan Sesi Pentadbir
  useEffect(() => {
    const semakPengesahan = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/admin/login');
        return;
      }

      const { data: profil } = await supabase
        .from('admin_profil')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      if (profil) {
        setProfilAdmin(profil);
        if (profil.peranan === 'admin_pesakit') {
          setTabAktif('pesakit');
        } else {
          setTabAktif('kewangan');
        }
      } else {
        setProfilAdmin({
          id: session.user.id,
          nama: 'Pentadbir',
          email: session.user.email || '',
          peranan: 'super_admin'
        });
        setTabAktif('kewangan');
      }

      setSedangSemakSesi(false);
    };

    semakPengesahan();
  }, [router]);

  const tanganiLogKeluar = async () => {
    await supabase.auth.signOut();
    router.replace('/admin/login');
  };

  // 2. Muat Semua Data Transaksi Masuk
  const muatDataKewangan = async () => {
    try {
      let { data: dataSemuaMasuk, error } = await supabase
        .from('lejar_kewangan')
        .select('*, pesakit(nama, no_ic)')
        .order('created_at', { ascending: false });

      if (error) {
        const fallback = await supabase
          .from('lejar_kewangan')
          .select('*')
          .order('id', { ascending: false });
        dataSemuaMasuk = fallback.data;
      }

      if (dataSemuaMasuk) {
        const hanyaMasuk = dataSemuaMasuk.filter(
          (trx: any) => !trx.jenis_transaksi || String(trx.jenis_transaksi).toLowerCase() !== 'keluar'
        );
        setSemuaTransaksiMasuk(hanyaMasuk);
      }
    } catch (err) {
      console.warn('Ralat memuat data kewangan:', err);
    }
  };

  const normalisasiTarikhStr = (str: string): string => {
    const bersih = str.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(bersih)) return bersih.slice(0, 10);
    if (bersih.includes('/')) {
      const [d, m, y] = bersih.split('/');
      if (d && m && y) return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    return '';
  };

  const ekstrakTarikhTrxMY = (trx: any): string => {
    if (trx.created_at) {
      const dariCreated = formatTarikhMY(trx.created_at);
      if (dariCreated) return dariCreated;
    }
    if (trx.tarikh) {
      return normalisasiTarikhStr(String(trx.tarikh));
    }
    return '';
  };

  const isTransaksiHariIni = (trx: any, targetHariIni: string): boolean => {
    if (trx.created_at && formatTarikhMY(trx.created_at) === targetHariIni) return true;
    if (trx.tarikh && normalisasiTarikhStr(String(trx.tarikh)) === targetHariIni) return true;
    return false;
  };

  // 3. Pengiraan Tarikh & Penapis Transaksi Dinamik
  const tarikhMulaMinggu = useMemo(() => {
    const [y, m, d] = tarikhHariIni.split('-').map(Number);
    const lokal = new Date(y, m - 1, d);
    const day = lokal.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    lokal.setDate(lokal.getDate() + diff);
    return `${lokal.getFullYear()}-${String(lokal.getMonth() + 1).padStart(2, '0')}-${String(lokal.getDate()).padStart(2, '0')}`;
  }, [tarikhHariIni]);

  const tarikhMulaBulan = useMemo(() => {
    return `${tarikhHariIni.slice(0, 7)}-01`;
  }, [tarikhHariIni]);

  const senaraiTahunTersedia = useMemo(() => {
    const setTahun = new Set<string>([tahunSemasa]);
    semuaTransaksiMasuk.forEach((trx) => {
      const t = ekstrakTarikhTrxMY(trx);
      if (t && t.length >= 4) {
        setTahun.add(t.slice(0, 4));
      }
    });
    return Array.from(setTahun).sort((a, b) => b.localeCompare(a));
  }, [semuaTransaksiMasuk, tahunSemasa]);

  const tahunSasaran = tahunKewanganPilihan === 'semua' ? tahunSemasa : tahunKewanganPilihan;

  const ringkasanKutipan = useMemo(() => {
    let hariIni = 0;
    let mingguIni = 0;
    let bulanIni = 0;
    let setahun = 0;
    let totalKutipan = 0;

    semuaTransaksiMasuk.forEach((trx) => {
      const val = Number(trx.jumlah) || 0;
      const t = ekstrakTarikhTrxMY(trx);

      totalKutipan += val;
      if (isTransaksiHariIni(trx, tarikhHariIni)) hariIni += val;
      if (t >= tarikhMulaMinggu) mingguIni += val;
      if (t >= tarikhMulaBulan) bulanIni += val;
      if (t.startsWith(tahunSasaran)) setahun += val;
    });

    return { hariIni, mingguIni, bulanIni, setahun, totalKutipan };
  }, [semuaTransaksiMasuk, tarikhHariIni, tarikhMulaMinggu, tarikhMulaBulan, tahunSasaran]);

  const transaksiDitapis = useMemo(() => {
    return semuaTransaksiMasuk.filter((trx) => {
      const t = ekstrakTarikhTrxMY(trx);
      if (tempohKewanganPilihan === 'hari') return isTransaksiHariIni(trx, tarikhHariIni);
      if (tempohKewanganPilihan === 'minggu') return t >= tarikhMulaMinggu;
      if (tempohKewanganPilihan === 'bulan') return t >= tarikhMulaBulan;
      if (tempohKewanganPilihan === 'tahun') return t.startsWith(tahunSasaran);
      return true;
    });
  }, [semuaTransaksiMasuk, tempohKewanganPilihan, tarikhHariIni, tarikhMulaMinggu, tarikhMulaBulan, tahunSasaran]);

  const pecahanKutipanAktif = useMemo(() => {
    let tunai = 0;
    let qr = 0;

    transaksiDitapis.forEach((trx) => {
      const val = Number(trx.jumlah) || 0;
      if (trx.kaedah_bayaran === 'tunai') tunai += val;
      if (trx.kaedah_bayaran === 'duitnow_qr') qr += val;
    });

    return {
      tunai,
      qr,
      bilanganResit: transaksiDitapis.length
    };
  }, [transaksiDitapis]);

  // Muat Data Modul Lain
  const muatDataInventori = async () => {
    const { data: bahan } = await supabase
      .from('bahan_penawar')
      .select('*')
      .order('nama_item', { ascending: true });
    if (bahan) {
      setSenaraiBahan(bahan);
      if (bahan.length > 0 && !bahanPilihanId) setBahanPilihanId(bahan[0].id);
    }

    const { data: log } = await supabase
      .from('inventori_log')
      .select('*, bahan_penawar(nama_item)')
      .order('created_at', { ascending: false });
    if (log) setSenaraiLog(log);
  };

  const muatDataPesakit = async () => {
    const { data } = await supabase
      .from('pesakit')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setSenaraiPesakit(data);
  };

  const muatDataPerawat = async () => {
    const { data } = await supabase
      .from('perawat')
      .select('*')
      .order('id', { ascending: true });
    if (data) setSenaraiPerawat(data);
  };

  const muatDataBilik = async () => {
    const { data } = await supabase
      .from('bilik_rawatan')
      .select('*, perawat(nama)')
      .order('id', { ascending: true });
    if (data) setSenaraiBilik(data);
  };

  const muatDataReaksi = async () => {
    const { data } = await supabase
      .from('reaksi_ruqyah')
      .select('*')
      .order('turutan', { ascending: true })
      .order('nama_reaksi', { ascending: true });
    if (data) setSenaraiReaksi(data);
  };

  const muatDataVideo = async () => {
    const { data } = await supabase
      .from('video_tv')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setSenaraiVideo(data);
  };

  const muatDataTicker = async () => {
    const { data } = await supabase
      .from('pengumuman_ticker')
      .select('*')
      .order('turutan', { ascending: true })
      .order('created_at', { ascending: false });
    if (data) {
      const rekodTemplate = data.find((item: any) => item.rujukan === '__SYSTEM_TEMPLATE_TV__');
      if (rekodTemplate?.teks_maksud) {
        const kod = rekodTemplate.teks_maksud;
        if (kod === 'klinik_klasik' || kod === 'klinik_media' || kod === 'klinik_puncak') {
          setTemplateTVAktif(kod);
        }
      }

      const rekodModPenawar = data.find((item: any) => item.rujukan === '__SYSTEM_MOD_PENAWAR__');
      if (rekodModPenawar?.teks_maksud === 'minimart' || rekodModPenawar?.teks_maksud === 'konsol') {
        setModPenawarAktif(rekodModPenawar.teks_maksud);
      }

      setSenaraiTicker(
        data.filter(
          (item: any) =>
            item.rujukan !== '__SYSTEM_TEMPLATE_TV__' &&
            item.rujukan !== '__SYSTEM_MOD_PENAWAR__'
        )
      );
    }
  };

  const tukarTemplateTV = async (kodTemplate: 'klinik_klasik' | 'klinik_media' | 'klinik_puncak') => {
    setMemproses(true);
    try {
      setTemplateTVAktif(kodTemplate);
      const { data: sediaAda } = await supabase
        .from('pengumuman_ticker')
        .select('id')
        .eq('rujukan', '__SYSTEM_TEMPLATE_TV__')
        .limit(1)
        .maybeSingle();

      if (sediaAda?.id) {
        const { error } = await supabase
          .from('pengumuman_ticker')
          .update({
            teks_maksud: kodTemplate,
            kategori: 'makluman',
            status_aktif: false
          })
          .eq('id', sediaAda.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('pengumuman_ticker').insert({
          teks_maksud: kodTemplate,
          rujukan: '__SYSTEM_TEMPLATE_TV__',
          kategori: 'makluman',
          turutan: 999,
          status_aktif: false
        });
        if (error) throw error;
      }
    } catch (err: any) {
      alert('Ralat menukar templat TV: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const tukarModPenawar = async (modBaharu: 'minimart' | 'konsol') => {
    setMemproses(true);
    try {
      setModPenawarAktif(modBaharu);
      const { data: sediaAda } = await supabase
        .from('pengumuman_ticker')
        .select('id')
        .eq('rujukan', '__SYSTEM_MOD_PENAWAR__')
        .limit(1)
        .maybeSingle();

      if (sediaAda?.id) {
        const { error } = await supabase
          .from('pengumuman_ticker')
          .update({
            teks_maksud: modBaharu,
            kategori: 'makluman',
            status_aktif: false
          })
          .eq('id', sediaAda.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('pengumuman_ticker').insert({
          teks_maksud: modBaharu,
          rujukan: '__SYSTEM_MOD_PENAWAR__',
          kategori: 'makluman',
          turutan: 998,
          status_aktif: false
        });
        if (error) throw error;
      }
    } catch (err: any) {
      alert('Ralat menukar mod operasi penawar: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const muatDataAdmin = async () => {
    const { data } = await supabase
      .from('admin_profil')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setSenaraiSemuaAdmin(data);
  };

  useEffect(() => {
    if (!sedangSemakSesi && profilAdmin) {
      const bolehKewangan = profilAdmin.peranan === 'super_admin' || profilAdmin.peranan === 'admin_kewangan_inventori';

      if (bolehKewangan) {
        muatDataKewangan();
        muatDataInventori();
        muatDataTicker();
      }
      if (profilAdmin.peranan === 'super_admin' || profilAdmin.peranan === 'admin_pesakit') {
        muatDataPesakit();
      }
      if (profilAdmin.peranan === 'super_admin') {
        muatDataPerawat();
        muatDataBilik();
        muatDataReaksi();
        muatDataVideo();
        muatDataTicker();
        muatDataAdmin();
      }

      const intervalKewangan = bolehKewangan
        ? setInterval(() => {
            muatDataKewangan();
            muatDataInventori();
          }, 4000)
        : null;

      const saluranKewangan = supabase
        .channel('admin_kewangan_realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'lejar_kewangan' }, () => {
          muatDataKewangan();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bahan_penawar' }, () => {
          muatDataInventori();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'inventori_log' }, () => {
          muatDataInventori();
        })
        .subscribe();

      return () => {
        if (intervalKewangan) clearInterval(intervalKewangan);
        supabase.removeChannel(saluranKewangan);
      };
    }
  }, [sedangSemakSesi, profilAdmin]);

  // A. Tindakan Inventori
  const toggleSelectAllBahan = () => {
    if (selectedBahan.length === senaraiBahan.length) {
      setSelectedBahan([]);
    } else {
      setSelectedBahan(senaraiBahan.map((b) => b.id));
    }
  };

  const toggleSelectBahan = (id: string) => {
    setSelectedBahan((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const padamBahanPukal = async () => {
    setMemproses(true);
    try {
      const { error } = await supabase.from('bahan_penawar').delete().in('id', selectedBahan);
      if (error) throw error;
      setSelectedBahan([]);
      muatDataInventori();
    } finally {
      setMemproses(false);
    }
  };

  // B. Tindakan Pesakit & Halaman (50 rekod setiap halaman)
  const REKOD_PER_HALAMAN = 50;

  const senaraiPesakitDitapis = useMemo(() => {
    return senaraiPesakit.filter(
      (p) =>
        p.nama.toLowerCase().includes(carianPesakit.toLowerCase()) ||
        p.no_ic.includes(carianPesakit) ||
        p.no_telefon.includes(carianPesakit)
    );
  }, [senaraiPesakit, carianPesakit]);

  const jumlahHalamanPesakit = Math.max(1, Math.ceil(senaraiPesakitDitapis.length / REKOD_PER_HALAMAN));
  const halamanPesakitSah = Math.min(halamanPesakit, jumlahHalamanPesakit);
  const senaraiPesakitHalaman = senaraiPesakitDitapis.slice(
    (halamanPesakitSah - 1) * REKOD_PER_HALAMAN,
    halamanPesakitSah * REKOD_PER_HALAMAN
  );

  const toggleSelectAllPesakit = () => {
    if (selectedPesakit.length === senaraiPesakitHalaman.length) {
      setSelectedPesakit([]);
    } else {
      setSelectedPesakit(senaraiPesakitHalaman.map((p) => p.id));
    }
  };

  const toggleSelectPesakit = (id: string) => {
    setSelectedPesakit((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const padamPesakitPukal = async () => {
    setMemproses(true);
    try {
      const { error } = await supabase.from('pesakit').delete().in('id', selectedPesakit);
      if (error) throw error;
      setSelectedPesakit([]);
      muatDataPesakit();
    } finally {
      setMemproses(false);
    }
  };

  // C. Tindakan Perawat
  const toggleSelectAllPerawat = () => {
    if (selectedPerawat.length === senaraiPerawat.length) {
      setSelectedPerawat([]);
    } else {
      setSelectedPerawat(senaraiPerawat.map((u) => u.id));
    }
  };

  const toggleSelectPerawat = (id: string) => {
    setSelectedPerawat((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const padamPerawatPukal = async () => {
    setMemproses(true);
    try {
      const { error } = await supabase.from('perawat').delete().in('id', selectedPerawat);
      if (error) throw error;
      setSelectedPerawat([]);
      muatDataPerawat();
    } finally {
      setMemproses(false);
    }
  };

  // D. Tindakan Kawalan Bilik Rawatan
  const toggleSelectAllBilik = () => {
    if (selectedBilik.length === senaraiBilik.length) {
      setSelectedBilik([]);
    } else {
      setSelectedBilik(senaraiBilik.map((b) => b.id));
    }
  };

  const toggleSelectBilik = (id: number) => {
    setSelectedBilik((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const padamBilikPukal = async () => {
    if (selectedBilik.length === 0) return;
    setMemproses(true);
    try {
      const { error } = await supabase.from('bilik_rawatan').delete().in('id', selectedBilik);
      if (error) throw error;
      setSelectedBilik([]);
      await muatDataBilik();
    } catch (err: any) {
      alert('Ralat memadam bilik: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const tanganiPadamSatuBilik = async (id: number) => {
    setMemproses(true);
    try {
      const { error } = await supabase.from('bilik_rawatan').delete().eq('id', id);
      if (error) throw error;
      setSelectedBilik((prev) => prev.filter((item) => item !== id));
      await muatDataBilik();
    } catch (err: any) {
      alert('Ralat memadam bilik: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const kosongkanBilik = async (id: number) => {
    setMemproses(true);
    try {
      await supabase.from('bilik_rawatan').update({
        perawat_semasa_id: null,
        status: 'kosong',
        sesi: null,
        waktu_check_in: null
      }).eq('id', id);
      muatDataBilik();
    } finally {
      setMemproses(false);
    }
  };

  const toggleStatusAktifBilik = async (bilik: BilikRawatanAdmin) => {
    setMemproses(true);
    try {
      await supabase.from('bilik_rawatan').update({
        status_aktif: !bilik.status_aktif
      }).eq('id', bilik.id);
      muatDataBilik();
    } finally {
      setMemproses(false);
    }
  };

  const simpanBilik = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNamaBilik.trim()) return;
    setMemproses(true);
    try {
      if (bilikDiedit) {
        const { error } = await supabase
          .from('bilik_rawatan')
          .update({
            nama_bilik: formNamaBilik.trim()
          })
          .eq('id', bilikDiedit.id);

        if (error) throw error;
        alert('Bilik rawatan berjaya dikemaskini!');
      } else {
        const { error } = await supabase.from('bilik_rawatan').insert({
          nama_bilik: formNamaBilik.trim(),
          status: 'kosong',
          status_aktif: true
        });

        if (error) throw error;
        alert('Bilik rawatan baharu didaftarkan!');
      }

      setBukaModalBilik(false);
      setBilikDiedit(null);
      setFormNamaBilik('');
      muatDataBilik();
    } catch (err: any) {
      alert('Ralat: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  // E. Tindakan Reaksi Ruqyah (CRUD Penuh)
  const toggleSelectAllReaksi = () => {
    if (selectedReaksi.length === senaraiReaksi.length) {
      setSelectedReaksi([]);
    } else {
      setSelectedReaksi(senaraiReaksi.map((r) => r.id));
    }
  };

  const toggleSelectReaksi = (id: string) => {
    setSelectedReaksi((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleStatusReaksi = async (r: ReaksiRuqyahAdmin) => {
    setMemproses(true);
    try {
      await supabase.from('reaksi_ruqyah').update({
        status_aktif: !r.status_aktif
      }).eq('id', r.id);
      muatDataReaksi();
    } finally {
      setMemproses(false);
    }
  };

  const tanganiPadamSatuReaksi = async (id: string) => {
    setMemproses(true);
    try {
      await supabase.from('reaksi_ruqyah').delete().eq('id', id);
      setSelectedReaksi((prev) => prev.filter((item) => item !== id));
      muatDataReaksi();
    } catch (err: any) {
      alert('Ralat memadam reaksi: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const padamReaksiPukal = async () => {
    if (selectedReaksi.length === 0) return;
    setMemproses(true);
    try {
      await supabase.from('reaksi_ruqyah').delete().in('id', selectedReaksi);
      setSelectedReaksi([]);
      muatDataReaksi();
    } catch (err: any) {
      alert('Ralat memadam reaksi: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const simpanReaksi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNamaReaksi.trim()) return;

    setMemproses(true);
    try {
      if (reaksiDiedit) {
        const { error } = await supabase.from('reaksi_ruqyah').update({
          nama_reaksi: formNamaReaksi.trim(),
          keterangan: formKeteranganReaksi.trim() || null
        }).eq('id', reaksiDiedit.id);

        if (error) throw error;
        alert('Reaksi ruqyah berjaya dikemaskini!');
      } else {
        const { error } = await supabase.from('reaksi_ruqyah').insert({
          nama_reaksi: formNamaReaksi.trim(),
          keterangan: formKeteranganReaksi.trim() || null,
          status_aktif: true,
          turutan: senaraiReaksi.length + 1
        });

        if (error) throw error;
        alert('Reaksi ruqyah baharu berjaya ditambah!');
      }

      setBukaModalReaksi(false);
      setReaksiDiedit(null);
      setFormNamaReaksi('');
      setFormKeteranganReaksi('');
      muatDataReaksi();
    } catch (err: any) {
      alert('Ralat: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  // F. Video TV
  const toggleSelectAllVideo = () => {
    if (selectedVideo.length === senaraiVideo.length) {
      setSelectedVideo([]);
    } else {
      setSelectedVideo(senaraiVideo.map((v) => v.id));
    }
  };

  const toggleSelectVideo = (id: string) => {
    setSelectedVideo((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const tanganiPadamSatuVideo = async (id: string) => {
    setMemproses(true);
    try {
      await supabase.from('video_tv').delete().eq('id', id);
      muatDataVideo();
    } finally {
      setMemproses(false);
    }
  };

  const padamVideoPukal = async () => {
    setMemproses(true);
    try {
      await supabase.from('video_tv').delete().in('id', selectedVideo);
      setSelectedVideo([]);
      muatDataVideo();
    } finally {
      setMemproses(false);
    }
  };

  const simpanVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTajukVideo.trim() || !formUrlVideo.trim()) return;

    setMemproses(true);
    try {
      const jenisAuto = formUrlVideo.includes('.mp4') ? 'mp4' : formJenisVideo;

      if (videoDiedit) {
        const { error } = await supabase.from('video_tv').update({
          tajuk: formTajukVideo.trim(),
          url_video: formUrlVideo.trim(),
          jenis: jenisAuto,
          loop_tunggal: formLoopVideo,
          kelantangan_audio: formKelantangan
        }).eq('id', videoDiedit.id);

        if (error) throw error;
        alert('Video siaran TV berjaya dikemaskini!');
      } else {
        const { error } = await supabase.from('video_tv').insert({
          tajuk: formTajukVideo.trim(),
          url_video: formUrlVideo.trim(),
          jenis: jenisAuto,
          loop_tunggal: formLoopVideo,
          kelantangan_audio: formKelantangan,
          status_aktif: true
        });

        if (error) throw error;
        alert('Video siaran TV berjaya ditambah!');
      }

      setBukaModalVideo(false);
      setVideoDiedit(null);
      setFormTajukVideo('');
      setFormUrlVideo('');
      setFormLoopVideo(false);
      setFormKelantangan(20);
      muatDataVideo();
    } catch (err: any) {
      alert('Ralat menyimpan video: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  // G. Siaran Ticker TV
  const simpanTicker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTeksMaksud.trim()) return;

    setMemproses(true);
    try {
      if (tickerDiedit) {
        const { error } = await supabase.from('pengumuman_ticker').update({
          teks_arab: formTeksArab.trim() || null,
          teks_maksud: formTeksMaksud.trim(),
          rujukan: formRujukan.trim() || null,
          kategori: formKategoriTicker,
          turutan: parseInt(formTurutanTicker, 10) || 1
        }).eq('id', tickerDiedit.id);

        if (error) throw error;
        alert('Makluman ticker dikemaskini!');
      } else {
        const { error } = await supabase.from('pengumuman_ticker').insert({
          teks_arab: formTeksArab.trim() || null,
          teks_maksud: formTeksMaksud.trim(),
          rujukan: formRujukan.trim() || null,
          kategori: formKategoriTicker,
          turutan: parseInt(formTurutanTicker, 10) || 1,
          status_aktif: true
        });

        if (error) throw error;
        alert('Makluman ticker baharu berjaya ditambah!');
      }

      setBukaModalTicker(false);
      setTickerDiedit(null);
      setFormTeksArab('');
      setFormTeksMaksud('');
      setFormRujukan('');
      setFormKategoriTicker('makluman');
      setFormTurutanTicker('1');
      muatDataTicker();
    } catch (err: any) {
      alert('Ralat simpan ticker: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const toggleStatusTicker = async (t: ItemTickerAdmin) => {
    setMemproses(true);
    try {
      await supabase.from('pengumuman_ticker').update({
        status_aktif: !t.status_aktif
      }).eq('id', t.id);
      muatDataTicker();
    } finally {
      setMemproses(false);
    }
  };

  const padamTicker = async (id: string) => {
    setMemproses(true);
    try {
      await supabase.from('pengumuman_ticker').delete().eq('id', id);
      muatDataTicker();
    } finally {
      setMemproses(false);
    }
  };

  // H. Admin
  const adminBolehDipadam = senaraiSemuaAdmin.filter((a) => a.id !== profilAdmin?.id);

  const toggleSelectAllAdmin = () => {
    if (selectedAdmin.length === adminBolehDipadam.length) {
      setSelectedAdmin([]);
    } else {
      setSelectedAdmin(adminBolehDipadam.map((a) => a.id));
    }
  };

  const toggleSelectAdmin = (id: string) => {
    setSelectedAdmin((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const padamAdminPukal = async () => {
    setMemproses(true);
    try {
      const { error } = await supabase.from('admin_profil').delete().in('id', selectedAdmin);
      if (error) throw error;
      setSelectedAdmin([]);
      muatDataAdmin();
    } finally {
      setMemproses(false);
    }
  };

  // Garis Masa Pesakit
  const bukaGarisMasaPesakit = async (pesakit: Pesakit) => {
    setPesakitGarisMasa(pesakit);
    const { data: sesi } = await supabase
      .from('sesi_rawatan')
      .select('*, perawat(nama, no_bilik)')
      .eq('pesakit_id', pesakit.id)
      .order('created_at', { ascending: false });
    setSejarahSesi(sesi || []);
  };

  const simpanKemaskiniPesakit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pesakitDiedit) return;
    setMemproses(true);

    try {
      await supabase.from('pesakit').update({
        nama: pesakitDiedit.nama.trim(),
        no_ic: pesakitDiedit.no_ic.trim(),
        no_telefon: pesakitDiedit.no_telefon.trim(),
        alamat: pesakitDiedit.alamat?.trim() || null
      }).eq('id', pesakitDiedit.id);

      alert('Profil pesakit berjaya dikemaskini!');
      setPesakitDiedit(null);
      muatDataPesakit();
    } finally {
      setMemproses(false);
    }
  };

  const simpanPerawat = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemproses(true);

    try {
      if (perawatDiedit && perawatDiedit.id) {
        const { error } = await supabase.from('perawat').update({
          nama: perawatDiedit.nama,
          no_bilik: '-',
          no_ic: perawatDiedit.no_ic,
          no_telefon: perawatDiedit.no_telefon,
          kelayakan: perawatDiedit.kelayakan,
          bidang_khusus: perawatDiedit.bidang_khusus,
          lesen_kkm: perawatDiedit.lesen_kkm?.trim() || null,
          status_lesen: perawatDiedit.status_lesen || 'Belum Didaftar',
          tarikh_tamat_lesen: perawatDiedit.tarikh_tamat_lesen || null,
          no_kad_perawat: perawatDiedit.no_kad_perawat?.trim() || null,
          status_aktif: perawatDiedit.status_aktif
        }).eq('id', perawatDiedit.id);

        if (error) throw error;
        alert('Maklumat perawat dikemaskini!');
      } else if (perawatDiedit) {
        const { error } = await supabase.from('perawat').insert({
          nama: perawatDiedit.nama,
          no_bilik: '-',
          no_ic: perawatDiedit.no_ic,
          no_telefon: perawatDiedit.no_telefon,
          kelayakan: perawatDiedit.kelayakan,
          bidang_khusus: perawatDiedit.bidang_khusus,
          lesen_kkm: perawatDiedit.lesen_kkm?.trim() || null,
          status_lesen: perawatDiedit.status_lesen || 'Belum Didaftar',
          tarikh_tamat_lesen: perawatDiedit.tarikh_tamat_lesen || null,
          no_kad_perawat: perawatDiedit.no_kad_perawat?.trim() || null,
          status_aktif: true
        });

        if (error) throw error;
        alert('Perawat baharu didaftarkan!');
      }
      setPerawatDiedit(null);
      setBukaModalPerawat(false);
      muatDataPerawat();
    } catch (err: any) {
      alert('Ralat menyimpan profil perawat: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const ciptaAdminBaharu = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemproses(true);

    try {
      const res = await fetch('/api/admin/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: adminNama,
          email: adminEmail,
          password: adminPassword,
          peranan: adminPeranan
        })
      });

      const hasil = await res.json();
      if (!res.ok) throw new Error(hasil.ralat || 'Gagal melantik admin');

      alert(hasil.mesej);
      setBukaModalAdmin(false);
      setAdminNama('');
      setAdminEmail('');
      setAdminPassword('');
      muatDataAdmin();
    } catch (err: any) {
      alert('Ralat: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const masukkanStok = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(kuantitiTambah, 10);
    if (!bahanPilihanId || !qty || qty <= 0) return alert('Kuantiti tidak sah.');
    setMemproses(true);
    try {
      const bahan = senaraiBahan.find((b) => b.id === bahanPilihanId);
      const bakiBaru = (bahan?.stok_semasa || 0) + qty;
      await supabase.from('bahan_penawar').update({ stok_semasa: bakiBaru }).eq('id', bahanPilihanId);
      await supabase.from('inventori_log').insert({
        bahan_id: bahanPilihanId,
        jenis_pergerakan: 'masuk',
        kuantiti: qty,
        baki_selepas: bakiBaru,
        catatan: catatanStok.trim() || 'Stok masuk oleh pentadbir'
      });
      setKuantitiTambah('');
      setCatatanStok('');
      muatDataInventori();
      alert(`Stok ditambah. Baki terkini: ${bakiBaru}`);
    } finally {
      setMemproses(false);
    }
  };

  const simpanItemBaharu = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemproses(true);
    try {
      await supabase.from('bahan_penawar').insert({
        nama_item: formNama.trim(),
        kategori: formKategori,
        harga: parseFloat(formHarga) || 0,
        stok_semasa: parseInt(formStokAwal, 10) || 0,
        tahap_amaran: parseInt(formTahapAmaran, 10) || 10
      });
      setBukaModalTambahBahan(false);
      muatDataInventori();
    } finally {
      setMemproses(false);
    }
  };

  const simpanKemaskiniItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemDiedit) return;
    setMemproses(true);
    try {
      await supabase.from('bahan_penawar').update({
        nama_item: formNama.trim(),
        kategori: formKategori,
        harga: parseFloat(formHarga) || 0,
        stok_semasa: parseInt(formStokAwal, 10) || 0,
        tahap_amaran: parseInt(formTahapAmaran, 10) || 10
      }).eq('id', itemDiedit.id);
      setItemDiedit(null);
      muatDataInventori();
    } finally {
      setMemproses(false);
    }
  };

  if (sedangSemakSesi) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0b1120', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#94a3b8' }}>Menyemak kelayakan pentadbir...</p>
      </div>
    );
  }

  const isSuper = profilAdmin?.peranan === 'super_admin';
  const isKewangan = isSuper || profilAdmin?.peranan === 'admin_kewangan_inventori';
  const isPesakit = isSuper || profilAdmin?.peranan === 'admin_pesakit';

  const labelTempoh = {
    hari: 'Hari Ini',
    minggu: 'Minggu Ini',
    bulan: 'Bulan Ini',
    tahun: `Setahun (${tahunSasaran})`,
    total: 'Keseluruhan (Semua Tahun)'
  }[tempohKewanganPilihan];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0b1120', width: '100%', padding: '1.5rem', boxSizing: 'border-box' }}>
      {/* =====================================================================
          GAYA CETAKAN DINAMIK:
          - Jika Modal Pelekat QR/Barcode dibuka -> Cetak Helaian Pelekat
          - Jika Modal Pelekat ditutup -> Cetak Laporan Penyata Kewangan A4
         ===================================================================== */}
      <style dangerouslySetInnerHTML={{ __html: `
        #print-financial-report {
          display: none;
        }
        #print-barcode-sheet {
          display: none;
        }

        @media print {
          ${itemLabelBarcode ? `
            @page {
              size: ${modKertasLabel === 'thermal_40x30' ? '40mm 30mm' : 'A4 portrait'};
              margin: ${modKertasLabel === 'thermal_40x30' ? '0mm' : '8mm 8mm'};
            }
            html, body {
              background-color: #ffffff !important;
              color: #000000 !important;
              margin: 0 !important;
              padding: 0 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .screen-only-wrapper, .no-print-modal, #print-financial-report {
              display: none !important;
            }
            #print-barcode-sheet {
              display: block !important;
              width: 100% !important;
              background: #ffffff !important;
              color: #000000 !important;
            }
          ` : `
            @page {
              size: A4 portrait;
              margin: 12mm 15mm;
            }
            html, body {
              background-color: #ffffff !important;
              color: #0f172a !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif !important;
              font-size: 10pt !important;
              margin: 0 !important;
              padding: 0 !important;
            }
            .screen-only-wrapper, .no-print-modal, #print-barcode-sheet {
              display: none !important;
            }
            #print-financial-report {
              display: block !important;
              width: 100% !important;
              color: #0f172a !important;
              background: #ffffff !important;
            }
          `}

          .print-header-box {
            text-align: center;
            border-bottom: 2px solid #0f172a;
            padding-bottom: 10px;
            margin-bottom: 14px;
          }
          .print-clinic-name {
            font-size: 15pt;
            font-weight: 700;
            color: #0f172a;
            margin: 0;
            letter-spacing: 0.5px;
          }
          .print-doc-title {
            font-size: 10pt;
            font-weight: 600;
            color: #475569;
            margin: 3px 0 0 0;
            text-transform: uppercase;
          }
          .print-meta-grid {
            display: flex;
            justify-content: space-between;
            font-size: 8.5pt;
            color: #64748b;
            margin-top: 6px;
          }
          .print-summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-bottom: 15px;
          }
          .print-summary-card {
            border: 1px solid #cbd5e1;
            border-radius: 5px;
            padding: 6px 8px;
            background-color: #f8fafc;
          }
          .print-summary-label {
            font-size: 7.5pt;
            font-weight: 600;
            color: #64748b;
            text-transform: uppercase;
          }
          .print-summary-value {
            font-size: 11pt;
            font-weight: 600;
            color: #0f172a;
            margin-top: 2px;
          }
          .print-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8.5pt;
          }
          .print-table th {
            background-color: #f1f5f9;
            border: 1px solid #cbd5e1;
            padding: 5px 7px;
            font-weight: 600;
            text-align: left;
            color: #1e293b;
          }
          .print-table td {
            border: 1px solid #e2e8f0;
            padding: 5px 7px;
            color: #334155;
          }
          .print-signatures {
            margin-top: 35px;
            display: flex;
            justify-content: space-between;
            page-break-inside: avoid;
          }
          .print-sig-box {
            width: 180px;
            text-align: center;
            font-size: 8.5pt;
          }
          .print-sig-line {
            border-bottom: 1px solid #0f172a;
            margin-top: 45px;
            margin-bottom: 4px;
          }
        }
      `}} />

      {/* =====================================================================
          DOKUMEN CETAKAN 1: HELAIAN PELEKAT QR / BARCODE PRODUK MINIMART
         ===================================================================== */}
      {itemLabelBarcode && (
        <div id="print-barcode-sheet">
          {modKertasLabel === 'a4_grid' ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '3.5mm',
              width: '100%'
            }}>
              {Array.from({ length: Math.max(1, bilanganLabelCetak) }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    border: '1px dashed #94a3b8',
                    borderRadius: '2mm',
                    padding: '2.5mm 3mm',
                    textAlign: 'center',
                    pageBreakInside: 'avoid',
                    boxSizing: 'border-box',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <div style={{ fontSize: '6.5pt', fontWeight: 800, letterSpacing: '0.04em', color: '#334155', textTransform: 'uppercase' }}>
                    MINIMART KOPERASI DARUSSYIFA&apos;
                  </div>
                  <div style={{ fontSize: '8.5pt', fontWeight: 900, color: '#000000', margin: '1mm 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {itemLabelBarcode.item.nama_item}
                  </div>

                  {jenisKodLabel === 'qr' ? (
                    <div style={{ display: 'flex', justifyContent: 'center', margin: '1.5mm 0' }}>
                      <QRCodeSVG value={dapatkanNilaiQRProduk(itemLabelBarcode.kod)} size={68} level="M" />
                    </div>
                  ) : (
                    <KomponenSvgBarcode kod={itemLabelBarcode.kod} tinggi={32} />
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1mm', fontSize: '8pt' }}>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{itemLabelBarcode.kod}</span>
                    <strong style={{ fontSize: '9pt', fontWeight: 900 }}>RM {Number(itemLabelBarcode.item.harga).toFixed(2)}</strong>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div>
              {Array.from({ length: Math.max(1, bilanganLabelCetak) }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: '40mm',
                    height: '30mm',
                    padding: '1.5mm 2mm',
                    textAlign: 'center',
                    boxSizing: 'border-box',
                    pageBreakAfter: 'always',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <div style={{ fontSize: '5.5pt', fontWeight: 800, textTransform: 'uppercase' }}>
                    KOPERASI DARUSSYIFA&apos;
                  </div>
                  <div style={{ fontSize: '7.5pt', fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {itemLabelBarcode.item.nama_item}
                  </div>

                  {jenisKodLabel === 'qr' ? (
                    <div style={{ display: 'flex', justifyContent: 'center', margin: '0.5mm 0' }}>
                      <QRCodeSVG value={dapatkanNilaiQRProduk(itemLabelBarcode.kod)} size={48} level="M" />
                    </div>
                  ) : (
                    <KomponenSvgBarcode kod={itemLabelBarcode.kod} tinggi={24} />
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '7pt' }}>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{itemLabelBarcode.kod}</span>
                    <strong style={{ fontWeight: 900 }}>RM {Number(itemLabelBarcode.item.harga).toFixed(2)}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          DOKUMEN CETAKAN 2: LAPORAN PENYATA KEWANGAN A4
         ===================================================================== */}
      <div id="print-financial-report">
        <div className="print-header-box">
          <h1 className="print-clinic-name">PUSAT RAWATAN ISLAM DARUL SYIFA&apos;</h1>
          <p className="print-doc-title">Laporan Penyata Kutipan &amp; Aliran Tunai ({labelTempoh})</p>
          <div className="print-meta-grid">
            <span>Tarikh: {new Date().toLocaleDateString('ms-MY')} {new Date().toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })}</span>
            <span>Pegawai: {profilAdmin?.nama} ({profilAdmin?.peranan.replace(/_/g, ' ')})</span>
          </div>
        </div>

        <div className="print-summary-grid">
          <div className="print-summary-card">
            <div className="print-summary-label">Kutipan ({labelTempoh})</div>
            <div className="print-summary-value">
              RM {(pecahanKutipanAktif.tunai + pecahanKutipanAktif.qr).toFixed(2)}
            </div>
          </div>
          <div className="print-summary-card">
            <div className="print-summary-label">Kutipan Tunai</div>
            <div className="print-summary-value">RM {pecahanKutipanAktif.tunai.toFixed(2)}</div>
          </div>
          <div className="print-summary-card">
            <div className="print-summary-label">DuitNow QR</div>
            <div className="print-summary-value">RM {pecahanKutipanAktif.qr.toFixed(2)}</div>
          </div>
          <div className="print-summary-card">
            <div className="print-summary-label">Bilangan Resit</div>
            <div className="print-summary-value">{pecahanKutipanAktif.bilanganResit} Resit</div>
          </div>
        </div>

        <table className="print-table">
          <thead>
            <tr>
              <th style={{ width: '35px', textAlign: 'center' }}>No.</th>
              <th>No. Resit</th>
              <th>Tarikh &amp; Masa</th>
              <th>Nama Pesakit / Saluran</th>
              <th>No. K/P</th>
              <th>Kaedah</th>
              <th style={{ textAlign: 'right' }}>Jumlah (RM)</th>
            </tr>
          </thead>
          <tbody>
            {transaksiDitapis.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '12px' }}>
                  Tiada rekod transaksi bagi tempoh {labelTempoh}.
                </td>
              </tr>
            ) : (
              transaksiDitapis.map((trx, idx) => (
                <tr key={trx.id}>
                  <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                  <td>{trx.no_resit}</td>
                  <td>{trx.created_at ? `${new Date(trx.created_at).toLocaleDateString('ms-MY')} ${new Date(trx.created_at).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })}` : (trx.tarikh || '-')}</td>
                  <td>{dapatkanNamaPelangganTrx(trx)}</td>
                  <td>{trx.pesakit?.no_ic || '-'}</td>
                  <td>{trx.kaedah_bayaran === 'tunai' ? 'Tunai' : 'DuitNow QR'}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>RM {Number(trx.jumlah).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="print-signatures">
          <div className="print-sig-box">
            <div className="print-sig-line"></div>
            <strong>Disediakan Oleh</strong>
            <div>Pegawai Farmasi / Kewangan</div>
          </div>
          <div className="print-sig-box">
            <div className="print-sig-line"></div>
            <strong>Disahkan Oleh</strong>
            <div>Pengurus / Tabib Kanan</div>
          </div>
        </div>
      </div>

      {/* PAPARAN SKRIN SISTEM */}
      <div className="screen-only-wrapper" style={{ width: '100%', maxWidth: '1440px', margin: '0 auto' }}>
        <div style={{ marginBottom: '1rem' }}>
          <Link href="/" style={{ color: '#64748b', fontSize: '0.85rem', textDecoration: 'none' }}>
            ← Menu Utama
          </Link>
        </div>

        <header className={styles.header} style={{ marginBottom: '1.25rem' }}>
          <div>
            <h1 className={styles.title} style={{ fontWeight: 600, fontSize: '1.35rem' }}>
              <Layers size={24} /> Pusat Pentadbir
              <span className={styles.adminRoleBadge} style={{ fontWeight: 500, fontSize: '0.72rem' }}>
                {profilAdmin?.peranan.replace(/_/g, ' ')}
              </span>
            </h1>
            <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#94a3b8', fontWeight: 400 }}>
              Log masuk sebagai: <strong>{profilAdmin?.nama}</strong> ({profilAdmin?.email})
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              onClick={() => {
                setItemLabelBarcode(null);
                setTimeout(() => window.print(), 100);
              }} 
              style={{ 
                backgroundColor: '#1e293b', 
                color: '#38bdf8', 
                border: '1px solid #334155', 
                padding: '0.45rem 0.85rem', 
                borderRadius: '0.45rem', 
                fontWeight: 500, 
                fontSize: '0.82rem', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.4rem' 
              }}
            >
              <Printer size={15} /> Cetak Laporan
            </button>
            <button 
              onClick={tanganiLogKeluar} 
              style={{ 
                backgroundColor: '#7f1d1d', 
                color: '#fca5a5', 
                border: '1px solid #991b1b', 
                padding: '0.45rem 0.85rem', 
                borderRadius: '0.45rem', 
                fontWeight: 500, 
                fontSize: '0.82rem', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.4rem' 
              }}
            >
              <LogOut size={15} /> Keluar
            </button>
          </div>
        </header>

        {/* Navigasi Tab */}
        <div className={styles.tabBar} style={{ marginBottom: '1.25rem' }}>
          {isKewangan && (
            <>
              <button onClick={() => setTabAktif('kewangan')} className={`${styles.tabBtn} ${tabAktif === 'kewangan' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
                <DollarSign size={16} /> Aliran Tunai &amp; Penyata
              </button>
              <button onClick={() => setTabAktif('inventori')} className={`${styles.tabBtn} ${tabAktif === 'inventori' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
                <Package size={16} /> Inventori &amp; Stok
              </button>
            </>
          )}

          {isPesakit && (
            <button onClick={() => setTabAktif('pesakit')} className={`${styles.tabBtn} ${tabAktif === 'pesakit' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
              <Users size={16} /> Direktori &amp; Sejarah Pesakit
            </button>
          )}

          {isSuper && (
            <>
              <button onClick={() => setTabAktif('perawat')} className={`${styles.tabBtn} ${tabAktif === 'perawat' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
                <Stethoscope size={16} /> Portfolio Perawat
              </button>
              <button onClick={() => setTabAktif('bilik')} className={`${styles.tabBtn} ${tabAktif === 'bilik' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
                <DoorOpen size={16} /> Kawalan Bilik Rawatan
              </button>
              <button onClick={() => setTabAktif('reaksi')} className={`${styles.tabBtn} ${tabAktif === 'reaksi' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
                <Sparkles size={16} /> Reaksi Ruqyah
              </button>
              <button onClick={() => setTabAktif('video')} className={`${styles.tabBtn} ${tabAktif === 'video' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
                <Film size={16} /> Siaran Video TV
              </button>
              <button onClick={() => setTabAktif('ticker')} className={`${styles.tabBtn} ${tabAktif === 'ticker' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
                <Radio size={16} /> Siaran Ticker TV
              </button>
              <button onClick={() => setTabAktif('admin')} className={`${styles.tabBtn} ${tabAktif === 'admin' ? styles.tabBtnActive : ''}`} style={{ fontWeight: 500 }}>
                <UserCheck size={16} /> Lantikan Pentadbir
              </button>
            </>
          )}
        </div>

        {/* ===================== TAB 1: ALIRAN TUNAI & PENYATA ===================== */}
        {tabAktif === 'kewangan' && isKewangan && (
          <div style={{ width: '100%' }}>
            {/* PANEL KAWALAN POLISI MOD PENAWAR */}
            <div
              style={{
                backgroundColor: '#162032',
                border: '1px solid #334155',
                borderRadius: '0.85rem',
                padding: '1rem 1.15rem',
                marginBottom: '1.15rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <ShoppingBag size={17} color="#34d399" /> Polisi Mod Penawar Konsol Perawat &amp; Minimart Koperasi
                  </h3>
                  <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
                    Pilih mod di bawah untuk menyembunyikan atau memaparkan medan &quot;2. Penawar / Ubat Diberikan&quot; di semua skrin Konsol Perawat (/perawat).
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setTabAktif('inventori')}
                    style={{
                      backgroundColor: '#1e293b',
                      color: '#34d399',
                      border: '1px solid #10b981',
                      padding: '0.4rem 0.8rem',
                      borderRadius: '0.45rem',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <Barcode size={15} /> Cetak Pelekat QR / Barcode Produk
                  </button>
                  <Link
                    href="/minimart"
                    style={{
                      backgroundColor: '#0d9488',
                      color: '#ffffff',
                      textDecoration: 'none',
                      padding: '0.4rem 0.85rem',
                      borderRadius: '0.45rem',
                      fontSize: '0.76rem',
                      fontWeight: 700
                    }}
                  >
                    Buka Kiosk Minimart (/minimart) →
                  </Link>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
                <div
                  onClick={() => tukarModPenawar('minimart')}
                  style={{
                    backgroundColor: modPenawarAktif === 'minimart' ? 'rgba(16, 185, 129, 0.12)' : '#0f172a',
                    border: modPenawarAktif === 'minimart' ? '2px solid #10b981' : '1px solid #334155',
                    borderRadius: '0.65rem',
                    padding: '0.85rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <strong style={{ color: '#f8fafc', fontSize: '0.85rem' }}>Mod Minimart Koperasi (Layan Diri)</strong>
                    {modPenawarAktif === 'minimart' && (
                      <span style={{ backgroundColor: '#10b981', color: '#022c22', fontSize: '0.65rem', fontWeight: 800, padding: '0.12rem 0.45rem', borderRadius: '0.25rem' }}>
                        AKTIF
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.74rem', color: '#94a3b8', lineHeight: 1.35 }}>
                    Sembunyikan medan &quot;Penawar / Ubat Diberikan&quot; di Konsol Perawat. Pesakit membeli ubat sendiri di Kiosk Minimart (/minimart).
                  </p>
                </div>

                <div
                  onClick={() => tukarModPenawar('konsol')}
                  style={{
                    backgroundColor: modPenawarAktif === 'konsol' ? 'rgba(56, 189, 248, 0.12)' : '#0f172a',
                    border: modPenawarAktif === 'konsol' ? '2px solid #38bdf8' : '1px solid #334155',
                    borderRadius: '0.65rem',
                    padding: '0.85rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <strong style={{ color: '#f8fafc', fontSize: '0.85rem' }}>Mod Konsol Perawat &amp; Kaunter Farmasi</strong>
                    {modPenawarAktif === 'konsol' && (
                      <span style={{ backgroundColor: '#38bdf8', color: '#082f49', fontSize: '0.65rem', fontWeight: 800, padding: '0.12rem 0.45rem', borderRadius: '0.25rem' }}>
                        AKTIF
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.74rem', color: '#94a3b8', lineHeight: 1.35 }}>
                    Paparkan medan &quot;Penawar / Ubat Diberikan&quot; di Konsol Perawat dan hantar giliran pesakit ke Kaunter Bayaran &amp; Farmasi.
                  </p>
                </div>
              </div>
            </div>

            <p style={{ margin: '0 0 0.85rem 0', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 400 }}>
              💡 <em>Klik pada mana-mana kad tempoh kutipan atau pilih tahun di jadual bawah untuk melihat penyata spesifik:</em>
            </p>

            {/* 5 KAD INTERAKTIF */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
              gap: '0.85rem',
              marginBottom: '1.25rem'
            }}>
              <div 
                onClick={() => {
                  setTahunKewanganPilihan(tahunSemasa);
                  setTempohKewanganPilihan('hari');
                }}
                style={{ 
                  backgroundColor: '#1e293b', 
                  border: tempohKewanganPilihan === 'hari' ? '1.5px solid #10b981' : '1px solid #334155', 
                  borderRadius: '0.75rem', 
                  padding: '0.95rem 1.05rem',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#34d399', fontSize: '0.72rem', fontWeight: 500, textTransform: 'uppercase' }}>
                    <TrendingUp size={14} /> Kutipan Hari Ini
                  </div>
                  {tempohKewanganPilihan === 'hari' && (
                    <span style={{ fontSize: '0.64rem', color: '#10b981', fontWeight: 500, backgroundColor: 'rgba(16, 185, 129, 0.15)', padding: '0.15rem 0.4rem', borderRadius: '0.25rem' }}>
                      Dipilih
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 600, color: '#10b981', marginTop: '0.4rem' }}>
                  RM {ringkasanKutipan.hariIni.toFixed(2)}
                </div>
              </div>

              <div 
                onClick={() => {
                  setTahunKewanganPilihan(tahunSemasa);
                  setTempohKewanganPilihan('minggu');
                }}
                style={{ 
                  backgroundColor: '#1e293b', 
                  border: tempohKewanganPilihan === 'minggu' ? '1.5px solid #06b6d4' : '1px solid #334155', 
                  borderRadius: '0.75rem', 
                  padding: '0.95rem 1.05rem',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#22d3ee', fontSize: '0.72rem', fontWeight: 500, textTransform: 'uppercase' }}>
                    <Calendar size={14} /> Kutipan Minggu Ini
                  </div>
                  {tempohKewanganPilihan === 'minggu' && (
                    <span style={{ fontSize: '0.64rem', color: '#06b6d4', fontWeight: 500, backgroundColor: 'rgba(6, 182, 212, 0.15)', padding: '0.15rem 0.4rem', borderRadius: '0.25rem' }}>
                      Dipilih
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 600, color: '#06b6d4', marginTop: '0.4rem' }}>
                  RM {ringkasanKutipan.mingguIni.toFixed(2)}
                </div>
              </div>

              <div 
                onClick={() => {
                  setTahunKewanganPilihan(tahunSemasa);
                  setTempohKewanganPilihan('bulan');
                }}
                style={{ 
                  backgroundColor: '#1e293b', 
                  border: tempohKewanganPilihan === 'bulan' ? '1.5px solid #38bdf8' : '1px solid #334155', 
                  borderRadius: '0.75rem', 
                  padding: '0.95rem 1.05rem',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#38bdf8', fontSize: '0.72rem', fontWeight: 500, textTransform: 'uppercase' }}>
                    <Calendar size={14} /> Kutipan Bulan Ini
                  </div>
                  {tempohKewanganPilihan === 'bulan' && (
                    <span style={{ fontSize: '0.64rem', color: '#38bdf8', fontWeight: 500, backgroundColor: 'rgba(56, 189, 248, 0.15)', padding: '0.15rem 0.4rem', borderRadius: '0.25rem' }}>
                      Dipilih
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 600, color: '#38bdf8', marginTop: '0.4rem' }}>
                  RM {ringkasanKutipan.bulanIni.toFixed(2)}
                </div>
              </div>

              <div 
                onClick={() => {
                  if (tahunKewanganPilihan === 'semua') setTahunKewanganPilihan(tahunSemasa);
                  setTempohKewanganPilihan('tahun');
                }}
                style={{ 
                  backgroundColor: '#1e293b', 
                  border: tempohKewanganPilihan === 'tahun' ? '1.5px solid #f59e0b' : '1px solid #334155', 
                  borderRadius: '0.75rem', 
                  padding: '0.95rem 1.05rem',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#fbbf24', fontSize: '0.72rem', fontWeight: 500, textTransform: 'uppercase' }}>
                    <Archive size={14} /> Kutipan Setahun ({tahunSasaran})
                  </div>
                  {tempohKewanganPilihan === 'tahun' && (
                    <span style={{ fontSize: '0.64rem', color: '#fbbf24', fontWeight: 500, backgroundColor: 'rgba(245, 158, 11, 0.15)', padding: '0.15rem 0.4rem', borderRadius: '0.25rem' }}>
                      Dipilih
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 600, color: '#fbbf24', marginTop: '0.4rem' }}>
                  RM {ringkasanKutipan.setahun.toFixed(2)}
                </div>
              </div>

              <div 
                onClick={() => {
                  setTahunKewanganPilihan('semua');
                  setTempohKewanganPilihan('total');
                }}
                style={{ 
                  backgroundColor: '#1e293b', 
                  border: tempohKewanganPilihan === 'total' ? '1.5px solid #a855f7' : '1px solid #334155', 
                  borderRadius: '0.75rem', 
                  padding: '0.95rem 1.05rem',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#c084fc', fontSize: '0.71rem', fontWeight: 500, textTransform: 'uppercase' }}>
                    <DollarSign size={14} /> Keseluruhan (Semua Tahun)
                  </div>
                  {tempohKewanganPilihan === 'total' && (
                    <span style={{ fontSize: '0.64rem', color: '#c084fc', fontWeight: 500, backgroundColor: 'rgba(168, 85, 247, 0.15)', padding: '0.15rem 0.4rem', borderRadius: '0.25rem' }}>
                      Dipilih
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 600, color: '#c084fc', marginTop: '0.4rem' }}>
                  RM {ringkasanKutipan.totalKutipan.toFixed(2)}
                </div>
              </div>
            </div>

            {/* 3 KOTAK PECAHAN */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '0.75rem', padding: '0.9rem 1.1rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Kutipan Tunai ({labelTempoh}):</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 600, color: '#f1f5f9', marginTop: '0.2rem' }}>
                  RM {pecahanKutipanAktif.tunai.toFixed(2)}
                </div>
              </div>

              <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '0.75rem', padding: '0.9rem 1.1rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Kutipan DuitNow QR ({labelTempoh}):</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 600, color: '#38bdf8', marginTop: '0.2rem' }}>
                  RM {pecahanKutipanAktif.qr.toFixed(2)}
                </div>
              </div>

              <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '0.75rem', padding: '0.9rem 1.1rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Bilangan Resit ({labelTempoh}):</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 600, color: '#f59e0b', marginTop: '0.2rem' }}>
                  {pecahanKutipanAktif.bilanganResit} Resit
                </div>
              </div>
            </div>

            {/* JADUAL TRANSAKSI */}
            <div className={styles.cardPanel} style={{ width: '100%', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div>
                  <h2 className={styles.panelTitle} style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
                    Rekod Transaksi Masuk — {labelTempoh}
                  </h2>
                  <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.75rem', color: '#64748b' }}>
                    Menunjukkan {transaksiDitapis.length} transaksi bagi pilihan aktif
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <label htmlFor="penapis-tahun-kewangan" style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 500 }}>
                      Arkib Tahun:
                    </label>
                    <select
                      id="penapis-tahun-kewangan"
                      value={tempohKewanganPilihan === 'total' ? 'semua' : tahunKewanganPilihan}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTahunKewanganPilihan(val);
                        if (val === 'semua') setTempohKewanganPilihan('total');
                        else setTempohKewanganPilihan('tahun');
                      }}
                      style={{
                        backgroundColor: '#0f172a',
                        color: '#fbbf24',
                        border: '1px solid #475569',
                        padding: '0.35rem 0.65rem',
                        borderRadius: '0.4rem',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {senaraiTahunTersedia.map((thn) => (
                        <option key={thn} value={thn}>
                          Tahun {thn} {thn === tahunSemasa ? '(Semasa)' : ''}
                        </option>
                      ))}
                      <option value="semua">Semua Tahun</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={muatDataKewangan}
                    style={{
                      backgroundColor: '#1e293b',
                      color: '#34d399',
                      border: '1px solid #334155',
                      padding: '0.35rem 0.75rem',
                      borderRadius: '0.4rem',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <RefreshCw size={13} /> Segar Semula
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setItemLabelBarcode(null);
                      setTimeout(() => window.print(), 100);
                    }}
                    style={{
                      backgroundColor: '#1e293b',
                      color: '#38bdf8',
                      border: '1px solid #334155',
                      padding: '0.35rem 0.75rem',
                      borderRadius: '0.4rem',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <Printer size={13} /> Cetak Penyata
                  </button>
                </div>
              </div>

              <div className={styles.tableWrapper}>
                <table className={styles.table} style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '45px', textAlign: 'center', fontWeight: 500, fontSize: '0.78rem' }}>No.</th>
                      <th style={{ fontWeight: 500, fontSize: '0.78rem' }}>No. Resit</th>
                      <th style={{ fontWeight: 500, fontSize: '0.78rem' }}>Hari / Tarikh</th>
                      <th style={{ fontWeight: 500, fontSize: '0.78rem' }}>Masa</th>
                      <th style={{ fontWeight: 500, fontSize: '0.78rem' }}>Nama Pesakit / Saluran</th>
                      <th style={{ fontWeight: 500, fontSize: '0.78rem' }}>Kaedah Bayaran</th>
                      <th style={{ textAlign: 'right', fontWeight: 500, fontSize: '0.78rem' }}>Jumlah (RM)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transaksiDitapis.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.85rem' }}>
                          Tiada rekod transaksi bagi tempoh {labelTempoh}.
                        </td>
                      </tr>
                    ) : (
                      transaksiDitapis.map((trx, idx) => {
                        const dariMinimart = String(trx.no_resit || '').startsWith('MM-');
                        return (
                          <tr key={trx.id}>
                            <td style={{ textAlign: 'center', color: '#64748b', fontSize: '0.8rem' }}>{idx + 1}</td>
                            <td style={{ color: dariMinimart ? '#34d399' : '#38bdf8', fontWeight: 600, fontSize: '0.8rem' }}>
                              {trx.no_resit}
                            </td>
                            <td style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                              {trx.created_at
                                ? new Date(trx.created_at).toLocaleDateString('ms-MY', { timeZone: 'Asia/Kuala_Lumpur' })
                                : (trx.tarikh || '-')}
                            </td>
                            <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                              {trx.created_at
                                ? new Date(trx.created_at).toLocaleTimeString('ms-MY', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit' })
                                : '-'}
                            </td>
                            <td style={{ fontWeight: 500, color: '#f1f5f9', fontSize: '0.8rem' }}>
                              {dapatkanNamaPelangganTrx(trx)}
                              {dariMinimart && trx.pesakit?.nama && (
                                <span style={{ marginLeft: '0.4rem', fontSize: '0.68rem', color: '#34d399', backgroundColor: 'rgba(16, 185, 129, 0.15)', padding: '0.1rem 0.4rem', borderRadius: '0.25rem' }}>
                                  Minimart
                                </span>
                              )}
                            </td>
                            <td>
                              <span 
                                className={`${styles.badgeMethod} ${trx.kaedah_bayaran === 'tunai' ? styles.methodCash : styles.methodQR}`}
                                style={{ fontWeight: 500, fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}
                              >
                                {trx.kaedah_bayaran === 'tunai' ? 'Tunai' : 'DuitNow QR'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', color: '#34d399', fontWeight: 600, fontSize: '0.82rem' }}>
                              +RM {Number(trx.jumlah).toFixed(2)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 2: INVENTORI & STOK ===================== */}
        {tabAktif === 'inventori' && isKewangan && (
          <div style={{ width: '100%' }}>
            <div className={styles.subTabBar}>
              <button onClick={() => setSubTabInventori('baki')} className={`${styles.subTabBtn} ${subTabInventori === 'baki' ? styles.subTabBtnActive : ''}`} style={{ fontWeight: 500 }}>Katalog Item &amp; QR / Barcode</button>
              <button onClick={() => setSubTabInventori('masuk')} className={`${styles.subTabBtn} ${subTabInventori === 'masuk' ? styles.subTabMasukActive : ''}`} style={{ fontWeight: 500 }}>Stok Masuk</button>
              <button onClick={() => setSubTabInventori('keluar')} className={`${styles.subTabBtn} ${subTabInventori === 'keluar' ? styles.subTabKeluarActive : ''}`} style={{ fontWeight: 500 }}>Stok Keluar</button>
            </div>

            {subTabInventori === 'baki' && (
              <div className={styles.cardPanel}>
                <div className={styles.tableHeaderActionRow}>
                  <div>
                    <h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>Katalog Inventori, Stok &amp; Cetakan Pelekat QR / Barcode</h2>
                    <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
                      Klik butang hijau <strong>Label QR / Barcode</strong> pada mana-mana item untuk mencetak pelekat harga &amp; QR Code bagi produk Minimart Koperasi.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {selectedBahan.length > 0 && (
                      <button onClick={padamBahanPukal} disabled={memproses} className={styles.btnBulkDelete}>
                        <Trash2 size={13} /> Padam Terpilih ({selectedBahan.length})
                      </button>
                    )}
                    <button onClick={() => setBukaModalTambahBahan(true)} className={styles.btnAction} style={{ fontWeight: 500 }}>
                      <PlusCircle size={14} /> Daftar Item
                    </button>
                  </div>
                </div>

                <div className={styles.tableWrapper}>
                  <table className={styles.table} style={{ width: '100%' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '40px', textAlign: 'center' }}>
                          <input type="checkbox" className={styles.tableCheckbox} checked={senaraiBahan.length > 0 && selectedBahan.length === senaraiBahan.length} onChange={toggleSelectAllBahan} />
                        </th>
                        <th style={{ width: '90px', textAlign: 'center', fontWeight: 500 }}>Kod Imbasan</th>
                        <th style={{ fontWeight: 500 }}>Nama Item</th>
                        <th style={{ fontWeight: 500 }}>Kategori / Barcode</th>
                        <th style={{ fontWeight: 500 }}>Harga</th>
                        <th style={{ fontWeight: 500 }}>Baki</th>
                        <th style={{ fontWeight: 500 }}>Status</th>
                        <th style={{ textAlign: 'center', fontWeight: 500 }}>Tindakan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {senaraiBahan.map((b, idx) => {
                        const kodImbas = dapatkanKodImbasanProduk(b, idx);
                        return (
                          <tr key={b.id}>
                            <td style={{ textAlign: 'center' }}>
                              <input type="checkbox" className={styles.tableCheckbox} checked={selectedBahan.includes(b.id)} onChange={() => toggleSelectBahan(b.id)} />
                            </td>
                            <td style={{ textAlign: 'center', color: '#38bdf8', fontFamily: 'monospace', fontWeight: 700 }}>
                              {kodImbas}
                            </td>
                            <td style={{ fontWeight: 500, color: '#f1f5f9' }}>{b.nama_item}</td>
                            <td>{b.kategori}</td>
                            <td>RM {Number(b.harga).toFixed(2)}</td>
                            <td style={{ fontWeight: 500 }}>{b.stok_semasa} unit</td>
                            <td>{b.stok_semasa <= b.tahap_amaran ? <span className={styles.badgeLow}>Rendah</span> : <span className={styles.badgeOk}>Cukup</span>}</td>
                            <td>
                              <div className={styles.actionGroup} style={{ justifyContent: 'center', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setItemLabelBarcode({ item: b, kod: kodImbas });
                                    setBilanganLabelCetak(24);
                                    setJenisKodLabel('qr');
                                  }}
                                  style={{
                                    backgroundColor: '#065f46',
                                    color: '#34d399',
                                    border: '1px solid #059669',
                                    borderRadius: '0.35rem',
                                    padding: '0.3rem 0.6rem',
                                    fontSize: '0.74rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem'
                                  }}
                                  title="Cetak pelekat QR / Barcode & harga untuk ditampal pada botol/produk"
                                >
                                  <Barcode size={13} /> Label QR / Barcode
                                </button>
                                <button type="button" onClick={() => { setItemDiedit(b); setFormNama(b.nama_item); setFormKategori(b.kategori); setFormHarga(String(b.harga)); setFormStokAwal(String(b.stok_semasa)); setFormTahapAmaran(String(b.tahap_amaran)); }} className={styles.btnEdit}>
                                  <Edit size={12} /> Edit
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {subTabInventori === 'masuk' && (
              <div>
                <div className={styles.cardPanel}>
                  <h2 className={styles.panelTitle} style={{ fontWeight: 600 }}>Kemasukan Stok Masuk</h2>
                  <form onSubmit={masukkanStok} className={styles.stockFormGrid}>
                    <select className={styles.selectField} value={bahanPilihanId} onChange={(e) => setBahanPilihanId(e.target.value)}>
                      {senaraiBahan.map(b => <option key={b.id} value={b.id}>{b.nama_item} (Baki: {b.stok_semasa})</option>)}
                    </select>
                    <input type="number" placeholder="Kuantiti" className={styles.inputField} value={kuantitiTambah} onChange={(e) => setKuantitiTambah(e.target.value)} />
                    <input type="text" placeholder="Catatan Pembekal" className={styles.inputField} value={catatanStok} onChange={(e) => setCatatanStok(e.target.value)} />
                    <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}><PlusCircle size={14} /> Tambah</button>
                  </form>
                </div>
              </div>
            )}

            {subTabInventori === 'keluar' && (
              <div className={styles.cardPanel}>
                <h2 className={styles.panelTitle} style={{ fontWeight: 600 }}>Rekod Stok Keluar (Kaunter Farmasi &amp; Minimart Koperasi)</h2>
                <div className={styles.tableWrapper}>
                  <table className={styles.table} style={{ width: '100%' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '45px', textAlign: 'center', fontWeight: 500 }}>No.</th>
                        <th style={{ fontWeight: 500 }}>Tarikh &amp; Masa</th>
                        <th style={{ fontWeight: 500 }}>Item</th>
                        <th style={{ fontWeight: 500 }}>Kuantiti Keluar</th>
                        <th style={{ fontWeight: 500 }}>Baki Tinggal</th>
                        <th style={{ fontWeight: 500 }}>Saluran / Catatan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {senaraiLog.filter(l => l.jenis_pergerakan === 'keluar').map((l, idx) => (
                        <tr key={l.id}>
                          <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                          <td>{new Date(l.created_at).toLocaleString('ms-MY')}</td>
                          <td style={{ fontWeight: 500 }}>{l.bahan_penawar?.nama_item}</td>
                          <td style={{ color: '#f87171', fontWeight: 500 }}>-{l.kuantiti}</td>
                          <td>{l.baki_selepas} unit</td>
                          <td style={{ color: String(l.catatan || '').includes('Minimart') ? '#34d399' : '#94a3b8', fontSize: '0.8rem' }}>
                            {l.catatan || 'Kaunter Farmasi'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================== TAB 3: DIREKTORI & SEJARAH PESAKIT ===================== */}
        {tabAktif === 'pesakit' && isPesakit && (
          <div className={styles.cardPanel} style={{ width: '100%' }}>
            <div className={styles.tableHeaderActionRow}>
              <div>
                <h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>Direktori Pesakit &amp; Rekod Rawatan</h2>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
                  Jumlah keseluruhan rekod aktif: <strong>{senaraiPesakit.length}</strong> pesakit
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {selectedPesakit.length > 0 && (
                  <button onClick={padamPesakitPukal} disabled={memproses} className={styles.btnBulkDelete}>
                    <Trash2 size={13} /> Padam Terpilih ({selectedPesakit.length})
                  </button>
                )}
                <input
                  type="text"
                  placeholder="Cari nama, No. IC, atau No. Tel..."
                  className={styles.searchBar}
                  value={carianPesakit}
                  onChange={(e) => {
                    setCarianPesakit(e.target.value);
                    setHalamanPesakit(1);
                    setSelectedPesakit([]);
                  }}
                />
              </div>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table} style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '40px', textAlign: 'center' }}>
                      <input type="checkbox" className={styles.tableCheckbox} checked={senaraiPesakitHalaman.length > 0 && selectedPesakit.length === senaraiPesakitHalaman.length} onChange={toggleSelectAllPesakit} />
                    </th>
                    <th style={{ width: '45px', textAlign: 'center', fontWeight: 500 }}>No.</th>
                    <th style={{ fontWeight: 500 }}>Nama Pesakit</th>
                    <th style={{ fontWeight: 500 }}>No. Kad Pengenalan</th>
                    <th style={{ fontWeight: 500 }}>No. Telefon</th>
                    <th style={{ fontWeight: 500 }}>Alamat Kediaman</th>
                    <th style={{ fontWeight: 500 }}>Tarikh Daftar</th>
                    <th style={{ textAlign: 'center', fontWeight: 500 }}>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {senaraiPesakitHalaman.map((p, idx) => (
                    <tr key={p.id}>
                      <td style={{ textAlign: 'center' }}>
                        <input type="checkbox" className={styles.tableCheckbox} checked={selectedPesakit.includes(p.id)} onChange={() => toggleSelectPesakit(p.id)} />
                      </td>
                      <td style={{ textAlign: 'center', color: '#64748b' }}>
                        {(halamanPesakitSah - 1) * REKOD_PER_HALAMAN + idx + 1}
                      </td>
                      <td style={{ color: '#f1f5f9', fontWeight: 500 }}>{p.nama}</td>
                      <td>{p.no_ic}</td>
                      <td>{p.no_telefon}</td>
                      <td>{p.alamat || <span style={{ color: '#64748b' }}>Belum diisi</span>}</td>
                      <td>{new Date(p.created_at).toLocaleDateString('ms-MY')}</td>
                      <td>
                        <div className={styles.actionGroup} style={{ justifyContent: 'center' }}>
                          <button onClick={() => setPesakitDiedit(p)} className={styles.btnEdit}><Edit size={12} /> Edit</button>
                          <button onClick={() => bukaGarisMasaPesakit(p)} className={styles.btnHistory}><History size={12} /> Sejarah</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {senaraiPesakitDitapis.length > REKOD_PER_HALAMAN && (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1rem',
                paddingTop: '0.85rem',
                borderTop: '1px solid #334155',
                fontSize: '0.8rem',
                color: '#94a3b8'
              }}>
                <span>
                  Paparan {(halamanPesakitSah - 1) * REKOD_PER_HALAMAN + 1} –{' '}
                  {Math.min(halamanPesakitSah * REKOD_PER_HALAMAN, senaraiPesakitDitapis.length)} daripada{' '}
                  <strong>{senaraiPesakitDitapis.length}</strong> pesakit
                </span>
                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    disabled={halamanPesakitSah <= 1}
                    onClick={() => {
                      setHalamanPesakit((prev) => Math.max(1, prev - 1));
                      setSelectedPesakit([]);
                    }}
                    style={{
                      backgroundColor: '#1e293b',
                      color: halamanPesakitSah <= 1 ? '#475569' : '#f1f5f9',
                      border: '1px solid #334155',
                      padding: '0.35rem 0.7rem',
                      borderRadius: '0.4rem',
                      cursor: halamanPesakitSah <= 1 ? 'not-allowed' : 'pointer',
                      fontSize: '0.78rem'
                    }}
                  >
                    ← Sebelum
                  </button>
                  <span style={{ color: '#e2e8f0', fontWeight: 600 }}>
                    Halaman {halamanPesakitSah} / {jumlahHalamanPesakit}
                  </span>
                  <button
                    type="button"
                    disabled={halamanPesakitSah >= jumlahHalamanPesakit}
                    onClick={() => {
                      setHalamanPesakit((prev) => Math.min(jumlahHalamanPesakit, prev + 1));
                      setSelectedPesakit([]);
                    }}
                    style={{
                      backgroundColor: '#1e293b',
                      color: halamanPesakitSah >= jumlahHalamanPesakit ? '#475569' : '#f1f5f9',
                      border: '1px solid #334155',
                      padding: '0.35rem 0.7rem',
                      borderRadius: '0.4rem',
                      cursor: halamanPesakitSah >= jumlahHalamanPesakit ? 'not-allowed' : 'pointer',
                      fontSize: '0.78rem'
                    }}
                  >
                    Seterusnya →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================== TAB 4: PORTFOLIO PERAWAT ===================== */}
        {tabAktif === 'perawat' && isSuper && (
          <div className={styles.cardPanel} style={{ width: '100%' }}>
            <div className={styles.tableHeaderActionRow}>
              <div><h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>Pengurusan Portfolio &amp; Tauliah Perawat</h2></div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {selectedPerawat.length > 0 && (
                  <button onClick={padamPerawatPukal} disabled={memproses} className={styles.btnBulkDelete}>
                    <Trash2 size={13} /> Padam Terpilih ({selectedPerawat.length})
                  </button>
                )}
                <button
                  onClick={() => {
                    setPerawatDiedit({
                      id: '',
                      nama: '',
                      no_bilik: '-',
                      no_ic: '',
                      no_telefon: '',
                      kelayakan: '',
                      bidang_khusus: '',
                      lesen_kkm: '',
                      status_lesen: 'Aktif',
                      tarikh_tamat_lesen: '',
                      no_kad_perawat: '',
                      status_aktif: true
                    });
                    setBukaModalPerawat(true);
                  }}
                  className={styles.btnAction}
                  style={{ fontWeight: 500 }}
                >
                  <PlusCircle size={14} /> Lantik Perawat Baharu
                </button>
              </div>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table} style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '40px', textAlign: 'center' }}>
                      <input type="checkbox" className={styles.tableCheckbox} checked={senaraiPerawat.length > 0 && selectedPerawat.length === senaraiPerawat.length} onChange={toggleSelectAllPerawat} />
                    </th>
                    <th style={{ width: '45px', textAlign: 'center', fontWeight: 500 }}>No.</th>
                    <th style={{ fontWeight: 500 }}>Nama Perawat</th>
                    <th style={{ fontWeight: 500 }}>No. Telefon</th>
                    <th style={{ fontWeight: 500 }}>Lesen KKM</th>
                    <th style={{ fontWeight: 500 }}>Status Lesen</th>
                    <th style={{ fontWeight: 500 }}>Tarikh Tamat</th>
                    <th style={{ fontWeight: 500 }}>Kad Perawat</th>
                    <th style={{ textAlign: 'center', fontWeight: 500 }}>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {senaraiPerawat.map((u, idx) => {
                    const sudahTamat = Boolean(u.tarikh_tamat_lesen && u.tarikh_tamat_lesen < tarikhHariIni);
                    const statusLesenPaparan = sudahTamat ? 'Tamat Tempoh' : (u.status_lesen || 'Belum Didaftar');

                    return (
                      <tr key={u.id}>
                        <td style={{ textAlign: 'center' }}>
                          <input type="checkbox" className={styles.tableCheckbox} checked={selectedPerawat.includes(u.id)} onChange={() => toggleSelectPerawat(u.id)} />
                        </td>
                        <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                        <td style={{ color: '#f1f5f9', fontWeight: 500 }}>{u.nama}</td>
                        <td>{u.no_telefon || '-'}</td>
                        <td style={{ color: u.lesen_kkm ? '#e2e8f0' : '#64748b', fontWeight: u.lesen_kkm ? 500 : 400 }}>
                          {u.lesen_kkm || '-'}
                        </td>
                        <td>
                          {statusLesenPaparan === 'Aktif' ? (
                            <span className={styles.badgeOk}>Aktif</span>
                          ) : statusLesenPaparan === 'Tamat Tempoh' ? (
                            <span className={styles.badgeLow}>Tamat Tempoh</span>
                          ) : statusLesenPaparan === 'Dalam Proses' ? (
                            <span
                              className={styles.badgeMethod}
                              style={{
                                backgroundColor: 'rgba(245, 158, 11, 0.18)',
                                color: '#fbbf24',
                                border: '1px solid rgba(245, 158, 11, 0.35)'
                              }}
                            >
                              Dalam Proses
                            </span>
                          ) : (
                            <span style={{ color: '#64748b', fontSize: '0.78rem' }}>{statusLesenPaparan}</span>
                          )}
                        </td>
                        <td style={{ color: sudahTamat ? '#f87171' : '#cbd5e1', fontWeight: sudahTamat ? 500 : 400 }}>
                          {u.tarikh_tamat_lesen
                            ? new Date(u.tarikh_tamat_lesen).toLocaleDateString('ms-MY')
                            : '-'}
                        </td>
                        <td>
                          {u.no_kad_perawat ? (
                            <span style={{ color: '#38bdf8', fontWeight: 500, fontFamily: 'monospace', fontSize: '0.82rem' }}>
                              {u.no_kad_perawat}
                            </span>
                          ) : (
                            <span style={{ color: '#64748b' }}>-</span>
                          )}
                        </td>
                        <td>
                          <div className={styles.actionGroup} style={{ justifyContent: 'center' }}>
                            <button onClick={() => { setPerawatDiedit(u); setBukaModalPerawat(true); }} className={styles.btnEdit}>
                              <Edit size={12} /> Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================== TAB 5: KAWALAN BILIK RAWATAN ===================== */}
        {tabAktif === 'bilik' && isSuper && (
          <div className={styles.cardPanel} style={{ width: '100%' }}>
            <div className={styles.tableHeaderActionRow}>
              <div>
                <h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>Kawalan Bilik Rawatan Fizikal</h2>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                  Pantau perawat yang sedang <em>check-in</em> di setiap bilik dan lepaskan bilik jika berlaku kekeliruan syif
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {selectedBilik.length > 0 && (
                  <button type="button" onClick={padamBilikPukal} disabled={memproses} className={styles.btnBulkDelete}>
                    <Trash2 size={13} /> Padam Terpilih ({selectedBilik.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setBilikDiedit(null);
                    setFormNamaBilik('');
                    setBukaModalBilik(true);
                  }}
                  className={styles.btnAction}
                  style={{ fontWeight: 500 }}
                >
                  <PlusCircle size={14} /> Tambah Bilik Rawatan
                </button>
              </div>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table} style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '40px', textAlign: 'center' }}>
                      <input type="checkbox" className={styles.tableCheckbox} checked={senaraiBilik.length > 0 && selectedBilik.length === senaraiBilik.length} onChange={toggleSelectAllBilik} />
                    </th>
                    <th style={{ width: '45px', textAlign: 'center', fontWeight: 500 }}>No.</th>
                    <th style={{ fontWeight: 500 }}>Nama Bilik</th>
                    <th style={{ fontWeight: 500 }}>Tabib Bertugas Semasa</th>
                    <th style={{ fontWeight: 500 }}>Sesi</th>
                    <th style={{ fontWeight: 500 }}>Status Penggunaan</th>
                    <th style={{ fontWeight: 500 }}>Operasi Bilik</th>
                    <th style={{ textAlign: 'center', fontWeight: 500 }}>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {senaraiBilik.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        Tiada bilik rawatan didaftarkan.
                      </td>
                    </tr>
                  ) : (
                    senaraiBilik.map((b, idx) => (
                      <tr key={b.id}>
                        <td style={{ textAlign: 'center' }}>
                          <input type="checkbox" className={styles.tableCheckbox} checked={selectedBilik.includes(b.id)} onChange={() => toggleSelectBilik(b.id)} />
                        </td>
                        <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                        <td style={{ color: '#f1f5f9', fontWeight: 500 }}>{b.nama_bilik}</td>
                        <td>
                          {b.perawat?.nama ? (
                            <span style={{ color: '#38bdf8', fontWeight: 500 }}>{b.perawat.nama}</span>
                          ) : (
                            <span style={{ color: '#64748b', fontStyle: 'italic' }}>Kosong (Tiada Perawat)</span>
                          )}
                        </td>
                        <td style={{ textTransform: 'capitalize' }}>{b.sesi || '-'}</td>
                        <td>
                          {b.perawat_semasa_id ? <span className={styles.badgeLow}>Digunakan</span> : <span className={styles.badgeOk}>Tersedia</span>}
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => toggleStatusAktifBilik(b)}
                            style={{
                              backgroundColor: b.status_aktif ? '#065f46' : '#7f1d1d',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '0.35rem',
                              padding: '0.25rem 0.6rem',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              cursor: 'pointer'
                            }}
                          >
                            {b.status_aktif ? 'Buka (Aktif)' : 'Tutup Bilik'}
                          </button>
                        </td>
                        <td>
                          <div className={styles.actionGroup} style={{ justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setBilikDiedit(b);
                                setFormNamaBilik(b.nama_bilik);
                                setBukaModalBilik(true);
                              }}
                              className={styles.btnEdit}
                              style={{ padding: '0.35rem 0.65rem' }}
                            >
                              <Edit size={12} /> Edit
                            </button>
                            {b.perawat_semasa_id && (
                              <button
                                type="button"
                                onClick={() => kosongkanBilik(b.id)}
                                className={styles.btnBulkDelete}
                                style={{ padding: '0.35rem 0.65rem' }}
                              >
                                Kosongkan Bilik
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={memproses}
                              onClick={() => tanganiPadamSatuBilik(b.id)}
                              className={styles.btnBulkDelete}
                              style={{ padding: '0.35rem 0.65rem' }}
                            >
                              <Trash2 size={12} /> Padam
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================== TAB 6: PENGURUSAN REAKSI RUQYAH ===================== */}
        {tabAktif === 'reaksi' && isSuper && (
          <div className={styles.cardPanel} style={{ width: '100%' }}>
            <div className={styles.tableHeaderActionRow}>
              <div>
                <h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>Pengurusan Senarai Reaksi Ruqyah</h2>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                  Tambah, kemaskini atau nyahaktifkan tag simptom reaksi ruqyah yang terpapar di konsol perawat
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {selectedReaksi.length > 0 && (
                  <button type="button" onClick={padamReaksiPukal} disabled={memproses} className={styles.btnBulkDelete}>
                    <Trash2 size={13} /> Padam Terpilih ({selectedReaksi.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setReaksiDiedit(null);
                    setFormNamaReaksi('');
                    setFormKeteranganReaksi('');
                    setBukaModalReaksi(true);
                  }}
                  className={styles.btnAction}
                  style={{ fontWeight: 500 }}
                >
                  <PlusCircle size={14} /> Tambah Reaksi Baharu
                </button>
              </div>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table} style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '40px', textAlign: 'center' }}>
                      <input type="checkbox" className={styles.tableCheckbox} checked={senaraiReaksi.length > 0 && selectedReaksi.length === senaraiReaksi.length} onChange={toggleSelectAllReaksi} />
                    </th>
                    <th style={{ width: '45px', textAlign: 'center', fontWeight: 500 }}>No.</th>
                    <th style={{ fontWeight: 500 }}>Nama Reaksi / Simptom</th>
                    <th style={{ fontWeight: 500 }}>Penerangan Klinikal (Pilihan)</th>
                    <th style={{ textAlign: 'center', fontWeight: 500 }}>Status</th>
                    <th style={{ textAlign: 'center', fontWeight: 500 }}>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {senaraiReaksi.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        Tiada reaksi ruqyah didaftarkan.
                      </td>
                    </tr>
                  ) : (
                    senaraiReaksi.map((r, idx) => (
                      <tr key={r.id}>
                        <td style={{ textAlign: 'center' }}>
                          <input type="checkbox" className={styles.tableCheckbox} checked={selectedReaksi.includes(r.id)} onChange={() => toggleSelectReaksi(r.id)} />
                        </td>
                        <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                        <td style={{ color: '#f1f5f9', fontWeight: 500 }}>{r.nama_reaksi}</td>
                        <td style={{ color: '#94a3b8' }}>{r.keterangan || '-'}</td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => toggleStatusReaksi(r)}
                            style={{
                              backgroundColor: r.status_aktif ? '#065f46' : '#7f1d1d',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '0.35rem',
                              padding: '0.25rem 0.6rem',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              cursor: 'pointer'
                            }}
                          >
                            {r.status_aktif ? 'Aktif' : 'Nyahaktif'}
                          </button>
                        </td>
                        <td>
                          <div className={styles.actionGroup} style={{ justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setReaksiDiedit(r);
                                setFormNamaReaksi(r.nama_reaksi);
                                setFormKeteranganReaksi(r.keterangan || '');
                                setBukaModalReaksi(true);
                              }}
                              className={styles.btnEdit}
                              style={{ padding: '0.35rem 0.65rem' }}
                            >
                              <Edit size={12} /> Edit
                            </button>
                            <button
                              type="button"
                              disabled={memproses}
                              onClick={() => tanganiPadamSatuReaksi(r.id)}
                              className={styles.btnBulkDelete}
                              style={{ padding: '0.35rem 0.65rem' }}
                            >
                              <Trash2 size={12} /> Padam
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================== TAB 7: SIARAN VIDEO TV ===================== */}
        {tabAktif === 'video' && isSuper && (
          <div style={{ width: '100%' }}>
            <div className={styles.cardPanel} style={{ width: '100%', marginBottom: '1.25rem' }}>
              <div style={{ marginBottom: '0.85rem' }}>
                <h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>
                  Pilihan Templat Paparan Skrin TV Klinik (/tv)
                </h2>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                  Klik pada mana-mana reka bentuk di bawah — paparan pada Android TV &amp; Smart TV akan bertukar secara automatik
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.85rem' }}>
                {[
                  {
                    kod: 'klinik_klasik' as const,
                    tajuk: 'Templat 1: Klasik Klinik',
                    warna: '#0d9488',
                    huraian: 'Susun atur seimbang (Panggilan + 4 Bilik + Video + Menunggu) dengan tema Teal Klinik & corak Islamik.'
                  },
                  {
                    kod: 'klinik_media' as const,
                    tajuk: 'Templat 2: Fokus Media & Edukasi',
                    warna: '#d97706',
                    huraian: 'Video besar (65% skrin kiri) dengan tema Warm Sand santai & hijau zaitun — sesuai untuk tayangan tazkirah.'
                  },
                  {
                    kod: 'klinik_puncak' as const,
                    tajuk: 'Templat 3: Mod Waktu Puncak & Farmasi',
                    warna: '#10b981',
                    huraian: 'Tanpa video; nombor mega, semua bilik serentak & panggilan Kaunter Farmasi (tema Emerald gelap kontras tinggi).'
                  }
                ].map((tpl) => {
                  const aktif = templateTVAktif === tpl.kod;
                  return (
                    <div
                      key={tpl.kod}
                      onClick={() => tukarTemplateTV(tpl.kod)}
                      style={{
                        backgroundColor: aktif ? '#1e293b' : '#0f172a',
                        border: aktif ? `2px solid ${tpl.warna}` : '1px solid #334155',
                        borderRadius: '0.75rem',
                        padding: '0.95rem',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                        <strong style={{ fontSize: '0.9rem', color: '#f8fafc' }}>{tpl.tajuk}</strong>
                        {aktif && (
                          <span style={{ backgroundColor: tpl.warna, color: '#04231d', fontSize: '0.68rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '0.3rem' }}>
                            AKTIF DI TV
                          </span>
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.76rem', color: '#94a3b8', lineHeight: 1.4 }}>{tpl.huraian}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={styles.cardPanel} style={{ width: '100%' }}>
              <div className={styles.tableHeaderActionRow}>
                <div>
                  <h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>Pengurusan Siaran Video Skrin TV</h2>
                  <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                    Tetapkan pautan YouTube atau fail MP4 untuk dimainkan di kotak dewan menunggu
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {selectedVideo.length > 0 && (
                    <button type="button" onClick={padamVideoPukal} disabled={memproses} className={styles.btnBulkDelete}>
                      <Trash2 size={13} /> Padam Terpilih ({selectedVideo.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setVideoDiedit(null);
                      setFormTajukVideo('');
                      setFormUrlVideo('');
                      setFormJenisVideo('youtube');
                      setFormLoopVideo(false);
                      setFormKelantangan(20);
                      setBukaModalVideo(true);
                    }}
                    className={styles.btnAction}
                    style={{ fontWeight: 500 }}
                  >
                    <PlusCircle size={14} /> Tambah Video TV
                  </button>
                </div>
              </div>

              <div className={styles.tableWrapper}>
                <table className={styles.table} style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px', textAlign: 'center' }}>
                        <input type="checkbox" className={styles.tableCheckbox} checked={senaraiVideo.length > 0 && selectedVideo.length === senaraiVideo.length} onChange={toggleSelectAllVideo} />
                      </th>
                      <th style={{ width: '45px', textAlign: 'center', fontWeight: 500 }}>No.</th>
                      <th style={{ fontWeight: 500 }}>Tajuk Video</th>
                      <th style={{ fontWeight: 500 }}>Jenis Media</th>
                      <th style={{ fontWeight: 500 }}>Pautan / URL</th>
                      <th style={{ fontWeight: 500 }}>Mod Mainan</th>
                      <th style={{ fontWeight: 500 }}>Kelantangan Audio</th>
                      <th style={{ textAlign: 'center', fontWeight: 500 }}>Tindakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {senaraiVideo.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                          Belum ada video siaran TV didaftarkan.
                        </td>
                      </tr>
                    ) : (
                      senaraiVideo.map((v, idx) => (
                        <tr key={v.id}>
                          <td style={{ textAlign: 'center' }}>
                            <input type="checkbox" className={styles.tableCheckbox} checked={selectedVideo.includes(v.id)} onChange={() => toggleSelectVideo(v.id)} />
                          </td>
                          <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                          <td style={{ color: '#f1f5f9', fontWeight: 500 }}>{v.tajuk}</td>
                          <td>
                            <span className={styles.badgeMethod} style={{ backgroundColor: v.jenis === 'youtube' ? '#dc2626' : '#0284c7', color: '#fff' }}>
                              {v.jenis.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#38bdf8', fontSize: '0.8rem' }}>
                            {v.url_video}
                          </td>
                          <td>
                            {v.loop_tunggal ? <span style={{ color: '#fbbf24', fontWeight: 500 }}>🔄 Berulang (Loop)</span> : <span style={{ color: '#94a3b8' }}>🔀 Main Rawak</span>}
                          </td>
                          <td>
                            <span style={{ fontWeight: 500, color: v.kelantangan_audio === 0 ? '#64748b' : v.kelantangan_audio <= 30 ? '#34d399' : '#f59e0b' }}>
                              {v.kelantangan_audio === 0 ? 'Bisu (0%)' : `${v.kelantangan_audio}%`}
                            </span>
                          </td>
                          <td>
                            <div className={styles.actionGroup} style={{ justifyContent: 'center' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setVideoDiedit(v);
                                  setFormTajukVideo(v.tajuk);
                                  setFormUrlVideo(v.url_video);
                                  setFormJenisVideo(v.jenis);
                                  setFormLoopVideo(v.loop_tunggal);
                                  setFormKelantangan(v.kelantangan_audio);
                                  setBukaModalVideo(true);
                                }}
                                className={styles.btnEdit}
                                style={{ padding: '0.35rem 0.65rem' }}
                              >
                                <Edit size={12} /> Edit
                              </button>
                              <button
                                type="button"
                                disabled={memproses}
                                onClick={() => tanganiPadamSatuVideo(v.id)}
                                className={styles.btnBulkDelete}
                                style={{ padding: '0.35rem 0.65rem' }}
                              >
                                <Trash2 size={12} /> Padam
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 8: SIARAN TICKER TV ===================== */}
        {tabAktif === 'ticker' && isSuper && (
          <div className={styles.cardPanel} style={{ width: '100%' }}>
            <div className={styles.tableHeaderActionRow}>
              <div>
                <h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>Pengurusan Siaran Ticker (Teks Bergerak TV)</h2>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                  Urus ayat al-Quran, hadis, kata-kata hikmah, dan makluman penting di bahagian bawah skrin TV
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTickerDiedit(null);
                  setFormTeksArab('');
                  setFormTeksMaksud('');
                  setFormRujukan('');
                  setFormKategoriTicker('makluman');
                  setFormTurutanTicker('1');
                  setBukaModalTicker(true);
                }}
                className={styles.btnAction}
                style={{ fontWeight: 500 }}
              >
                <PlusCircle size={14} /> Tambah Mesej Ticker
              </button>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table} style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '45px', textAlign: 'center', fontWeight: 500 }}>No.</th>
                    <th style={{ fontWeight: 500 }}>Kategori</th>
                    <th style={{ fontWeight: 500 }}>Teks Maksud / Pengumuman</th>
                    <th style={{ fontWeight: 500 }}>Teks Arab (Pilihan)</th>
                    <th style={{ fontWeight: 500 }}>Rujukan</th>
                    <th style={{ textAlign: 'center', fontWeight: 500 }}>Status</th>
                    <th style={{ textAlign: 'center', fontWeight: 500 }}>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {senaraiTicker.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        Tiada makluman ticker didaftarkan.
                      </td>
                    </tr>
                  ) : (
                    senaraiTicker.map((t, idx) => (
                      <tr key={t.id}>
                        <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                        <td>
                          <span className={styles.badgeMethod} style={{
                            backgroundColor: t.kategori === 'ayat_syifa' ? '#065f46' : t.kategori === 'promosi' ? '#854d0e' : '#0284c7',
                            color: '#fff',
                            textTransform: 'uppercase',
                            fontWeight: 500
                          }}>
                            {t.kategori ? t.kategori.replace('_', ' ') : 'MAKLUMAN'}
                          </span>
                        </td>
                        <td style={{ color: '#f1f5f9' }}>{t.teks_maksud}</td>
                        <td style={{ color: '#38bdf8', direction: 'rtl', fontFamily: 'serif' }}>{t.teks_arab || '-'}</td>
                        <td>{t.rujukan || '-'}</td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => toggleStatusTicker(t)}
                            style={{
                              backgroundColor: t.status_aktif ? '#065f46' : '#7f1d1d',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '0.35rem',
                              padding: '0.25rem 0.6rem',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              cursor: 'pointer'
                            }}
                          >
                            {t.status_aktif ? 'Aktif' : 'Senyap'}
                          </button>
                        </td>
                        <td>
                          <div className={styles.actionGroup} style={{ justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setTickerDiedit(t);
                                setFormTeksArab(t.teks_arab || '');
                                setFormTeksMaksud(t.teks_maksud);
                                setFormRujukan(t.rujukan || '');
                                setFormKategoriTicker(t.kategori || 'makluman');
                                setFormTurutanTicker(String(t.turutan || 1));
                                setBukaModalTicker(true);
                              }}
                              className={styles.btnEdit}
                              style={{ padding: '0.35rem 0.65rem' }}
                            >
                              <Edit size={12} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => padamTicker(t.id)}
                              className={styles.btnBulkDelete}
                              style={{ padding: '0.35rem 0.65rem' }}
                            >
                              <Trash2 size={12} /> Padam
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================== TAB 9: LANTIKAN PENTADBIR ===================== */}
        {tabAktif === 'admin' && isSuper && (
          <div className={styles.cardPanel} style={{ width: '100%' }}>
            <div className={styles.tableHeaderActionRow}>
              <div><h2 className={styles.panelTitle} style={{ margin: 0, fontWeight: 600 }}>Pengurusan &amp; Lantikan Pentadbir Sistem</h2></div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {selectedAdmin.length > 0 && (
                  <button onClick={padamAdminPukal} disabled={memproses} className={styles.btnBulkDelete}>
                    <Trash2 size={13} /> Padam Terpilih ({selectedAdmin.length})
                  </button>
                )}
                <button onClick={() => setBukaModalAdmin(true)} className={styles.btnAction} style={{ fontWeight: 500 }}>
                  <PlusCircle size={14} /> Lantik Pentadbir Baharu
                </button>
              </div>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table} style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '40px', textAlign: 'center' }}>
                      <input type="checkbox" className={styles.tableCheckbox} checked={adminBolehDipadam.length > 0 && selectedAdmin.length === adminBolehDipadam.length} onChange={toggleSelectAllAdmin} />
                    </th>
                    <th style={{ width: '45px', textAlign: 'center', fontWeight: 500 }}>No.</th>
                    <th style={{ fontWeight: 500 }}>Nama Pentadbir</th>
                    <th style={{ fontWeight: 500 }}>E-mel</th>
                    <th style={{ fontWeight: 500 }}>Peranan Capaian</th>
                    <th style={{ fontWeight: 500 }}>Tarikh Lantikan</th>
                  </tr>
                </thead>
                <tbody>
                  {senaraiSemuaAdmin.map((adm, idx) => {
                    const sayaSendiri = adm.id === profilAdmin?.id;
                    return (
                      <tr key={adm.id}>
                        <td style={{ textAlign: 'center' }}>
                          {!sayaSendiri ? (
                            <input type="checkbox" className={styles.tableCheckbox} checked={selectedAdmin.includes(adm.id)} onChange={() => toggleSelectAdmin(adm.id)} />
                          ) : (
                            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Saya</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                        <td style={{ color: '#f1f5f9', fontWeight: 500 }}>{adm.nama}</td>
                        <td>{adm.email}</td>
                        <td>
                          <span className={styles.adminRoleBadge} style={{ fontWeight: 500 }}>
                            {adm.peranan.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td>{new Date(adm.created_at || Date.now()).toLocaleDateString('ms-MY')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================
          MODAL-MODAL SISTEM (DISEMBUNYIKAN SEMASA PRINT)
         ======================================================== */}

      {/* MODAL CETAK PELEKAT QR / BARCODE PRODUK MINIMART */}
      {itemLabelBarcode && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent} style={{ maxWidth: '490px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Barcode size={20} color="#34d399" /> Cetak Pelekat QR / Barcode Produk
              </h3>
              <button
                type="button"
                onClick={() => setItemLabelBarcode(null)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* PILIHAN JENIS KOD: QR CODE (KAMERA TELEFON/WEBCAM) ATAU BARCODE 1D */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
              <button
                type="button"
                onClick={() => setJenisKodLabel('qr')}
                style={{
                  backgroundColor: jenisKodLabel === 'qr' ? 'rgba(16, 185, 129, 0.18)' : '#0f172a',
                  border: jenisKodLabel === 'qr' ? '2px solid #10b981' : '1px solid #334155',
                  color: '#f8fafc',
                  borderRadius: '0.55rem',
                  padding: '0.6rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                ✓ QR Code Pintar<br />
                <span style={{ fontSize: '0.68rem', color: '#34d399', fontWeight: 500 }}>
                  (Sesuai Kamera HP &amp; Webcam)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setJenisKodLabel('barcode')}
                style={{
                  backgroundColor: jenisKodLabel === 'barcode' ? 'rgba(56, 189, 248, 0.18)' : '#0f172a',
                  border: jenisKodLabel === 'barcode' ? '2px solid #38bdf8' : '1px solid #334155',
                  color: '#f8fafc',
                  borderRadius: '0.55rem',
                  padding: '0.6rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Garis Barcode 1D<br />
                <span style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 500 }}>
                  (Khas Laser USB Scanner)
                </span>
              </button>
            </div>

            {/* PRATONTON PELEKAT */}
            <div style={{
              backgroundColor: '#ffffff',
              color: '#000000',
              borderRadius: '0.65rem',
              padding: '1rem 1.25rem',
              margin: '0 auto 1.15rem auto',
              maxWidth: '250px',
              textAlign: 'center',
              border: '2px dashed #0d9488'
            }}>
              <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#334155', letterSpacing: '0.04em' }}>
                MINIMART KOPERASI DARUSSYIFA&apos;
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 900, color: '#000000', margin: '0.2rem 0 0.45rem 0' }}>
                {itemLabelBarcode.item.nama_item}
              </div>

              {jenisKodLabel === 'qr' ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '6px', backgroundColor: '#ffffff' }}>
                  <QRCodeSVG value={dapatkanNilaiQRProduk(itemLabelBarcode.kod)} size={115} level="M" />
                </div>
              ) : (
                <div style={{ padding: '6px 0', backgroundColor: '#ffffff' }}>
                  <KomponenSvgBarcode kod={itemLabelBarcode.kod} tinggi={48} />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.45rem', fontSize: '0.84rem' }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 800 }}>{itemLabelBarcode.kod}</span>
                <strong style={{ fontSize: '0.98rem', fontWeight: 900 }}>
                  RM {Number(itemLabelBarcode.item.harga).toFixed(2)}
                </strong>
              </div>
            </div>

            <div className={styles.formGridModal}>
              <div className={styles.formGroupFull}>
                <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500, display: 'block', marginBottom: '0.3rem' }}>
                  Jenis Kertas / Pencetak Pelekat:
                </label>
                <select
                  className={styles.selectField}
                  value={modKertasLabel}
                  onChange={(e) => {
                    const m = e.target.value as 'a4_grid' | 'thermal_40x30';
                    setModKertasLabel(m);
                    if (m === 'a4_grid' && bilanganLabelCetak < 6) setBilanganLabelCetak(24);
                  }}
                >
                  <option value="a4_grid">Kertas Sticker A4 (Grid 3 Lajur — 24 keping semuka)</option>
                  <option value="thermal_40x30">Thermal Label Printer Gulung (Saiz 40mm × 30mm)</option>
                </select>
              </div>

              <div className={styles.formGroupFull}>
                <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500, display: 'block', marginBottom: '0.3rem' }}>
                  Bilangan Keping Pelekat Hendak Dicetak:
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    className={styles.inputField}
                    value={bilanganLabelCetak}
                    onChange={(e) => setBilanganLabelCetak(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  />
                  {[10, 24, 48].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setBilanganLabelCetak(qty)}
                      style={{
                        backgroundColor: bilanganLabelCetak === qty ? '#0d9488' : '#1e293b',
                        color: '#ffffff',
                        border: '1px solid #334155',
                        borderRadius: '0.4rem',
                        padding: '0.45rem 0.65rem',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {qty}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={styles.modalActions} style={{ marginTop: '1.25rem' }}>
              <button type="button" onClick={() => setItemLabelBarcode(null)} className={styles.btnCancel}>
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className={styles.btnAction}
                style={{ fontWeight: 700, backgroundColor: '#059669' }}
              >
                <Printer size={15} /> Cetak {bilanganLabelCetak} Pelekat Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: EDIT PESAKIT */}
      {pesakitDiedit && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Kemaskini Profil &amp; Alamat Pesakit</h3>
              <button onClick={() => setPesakitDiedit(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={simpanKemaskiniPesakit}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Nama Penuh:</label>
                  <input type="text" required className={styles.inputField} value={pesakitDiedit.nama} onChange={(e) => setPesakitDiedit({ ...pesakitDiedit, nama: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>No. Kad Pengenalan:</label>
                  <input type="text" required className={styles.inputField} value={pesakitDiedit.no_ic} onChange={(e) => setPesakitDiedit({ ...pesakitDiedit, no_ic: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>No. Telefon:</label>
                  <input type="text" required className={styles.inputField} value={pesakitDiedit.no_telefon} onChange={(e) => setPesakitDiedit({ ...pesakitDiedit, no_telefon: e.target.value })} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Alamat Kediaman Pesakit:</label>
                  <textarea rows={3} className={styles.inputField} value={pesakitDiedit.alamat || ''} onChange={(e) => setPesakitDiedit({ ...pesakitDiedit, alamat: e.target.value })} />
                </div>
              </div>
              <div className={styles.modalActions}>
                <button type="button" onClick={() => setPesakitDiedit(null)} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}><Edit size={14} /> Simpan Maklumat</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SEJARAH RAWATAN PESAKIT */}
      {pesakitGarisMasa && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <div><h3 className={styles.modalTitle}>Sejarah Rawatan: {pesakitGarisMasa.nama}</h3></div>
              <button onClick={() => setPesakitGarisMasa(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div>
              {sejarahSesi.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '0.85rem', textAlign: 'center', padding: '2rem' }}>
                  Belum ada rekod sejarah sesi rawatan lampau bagi pesakit ini.
                </p>
              ) : (
                sejarahSesi.map((s) => (
                  <div key={s.id} className={styles.timelineItem}>
                    <div className={styles.timelineDot}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.2rem' }}>
                      <span>{new Date(s.created_at).toLocaleDateString('ms-MY')}</span>
                      <strong style={{ color: '#38bdf8', fontWeight: 500 }}>{s.perawat?.nama}</strong>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#f1f5f9' }}>
                      <strong>Dapatan / Reaksi:</strong> {Array.isArray(s.reaksi_rawatan) ? s.reaksi_rawatan.join(', ') : s.dapatan_gangguan}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className={styles.modalActions} style={{ marginTop: '1.5rem' }}>
              <button type="button" onClick={() => setPesakitGarisMasa(null)} className={styles.btnCancel}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: PORTFOLIO PERAWAT */}
      {bukaModalPerawat && perawatDiedit && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{perawatDiedit.id ? 'Kemaskini Perawat' : 'Daftar Perawat Baharu'}</h3>
              <button onClick={() => setBukaModalPerawat(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={simpanPerawat}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Nama Penuh (Beserta Gelaran):</label>
                  <input type="text" required placeholder="cth: Ustaz Dr. Amri Mahmud" className={styles.inputField} value={perawatDiedit.nama} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, nama: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Kad Perawat (No. Ahli / Tauliah):</label>
                  <input type="text" placeholder="cth: DS-PRW-001" className={styles.inputField} value={perawatDiedit.no_kad_perawat || ''} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, no_kad_perawat: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>No. Telefon:</label>
                  <input type="text" placeholder="012-3456789" className={styles.inputField} value={perawatDiedit.no_telefon || ''} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, no_telefon: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>No. Lesen KKM (PT&amp;K):</label>
                  <input type="text" placeholder="cth: KKM/PTK/2026/00123" className={styles.inputField} value={perawatDiedit.lesen_kkm || ''} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, lesen_kkm: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Status Lesen KKM:</label>
                  <select className={styles.selectField} value={perawatDiedit.status_lesen || 'Aktif'} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, status_lesen: e.target.value })}>
                    <option value="Aktif">Aktif</option>
                    <option value="Dalam Proses">Dalam Proses</option>
                    <option value="Tamat Tempoh">Tamat Tempoh</option>
                    <option value="Belum Didaftar">Belum Didaftar</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Tarikh Tamat Lesen:</label>
                  <input type="date" className={styles.inputField} value={perawatDiedit.tarikh_tamat_lesen ? String(perawatDiedit.tarikh_tamat_lesen).slice(0, 10) : ''} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, tarikh_tamat_lesen: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Status Perkhidmatan Klinik:</label>
                  <select className={styles.selectField} value={perawatDiedit.status_aktif ? 'true' : 'false'} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, status_aktif: e.target.value === 'true' })}>
                    <option value="true">Aktif Bertugas</option>
                    <option value="false">Bercuti / Tidak Aktif</option>
                  </select>
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>No. Bilik Rawatan:</label>
                  <input type="text" disabled className={styles.inputField} value="Ditetapkan Semasa Check-In" style={{ opacity: 0.6, cursor: 'not-allowed', backgroundColor: '#0f172a' }} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Kelayakan / Sijil Tauliah:</label>
                  <input type="text" placeholder="cth: Sijil Rawatan Islam Darul Syifa (Kohort 2020)" className={styles.inputField} value={perawatDiedit.kelayakan || ''} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, kelayakan: e.target.value })} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Bidang Tumpuan / Kepakaran Ruqyah:</label>
                  <input type="text" placeholder="cth: Gangguan Sihir Rumah Tangga & Trauma Emosi" className={styles.inputField} value={perawatDiedit.bidang_khusus || ''} onChange={(e) => setPerawatDiedit({ ...perawatDiedit, bidang_khusus: e.target.value })} />
                </div>
              </div>
              <div className={styles.modalActions}>
                <button type="button" onClick={() => setBukaModalPerawat(false)} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}><PlusCircle size={14} /> Simpan Portfolio</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: TAMBAH / EDIT BILIK RAWATAN */}
      {bukaModalBilik && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent} style={{ maxWidth: '420px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{bilikDiedit ? 'Kemaskini Bilik Rawatan' : 'Daftar Bilik Rawatan Baharu'}</h3>
              <button onClick={() => { setBukaModalBilik(false); setBilikDiedit(null); setFormNamaBilik(''); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={simpanBilik}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Nama Bilik Fizikal:</label>
                  <input type="text" required placeholder="cth: Bilik 5" className={styles.inputField} value={formNamaBilik} onChange={(e) => setFormNamaBilik(e.target.value)} />
                </div>
              </div>
              <div className={styles.modalActions}>
                <button type="button" onClick={() => { setBukaModalBilik(false); setBilikDiedit(null); setFormNamaBilik(''); }} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}>
                  <PlusCircle size={14} /> {bilikDiedit ? 'Simpan Kemaskini' : 'Simpan Bilik'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: TAMBAH / EDIT REAKSI RUQYAH */}
      {bukaModalReaksi && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent} style={{ maxWidth: '460px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{reaksiDiedit ? 'Kemaskini Reaksi Ruqyah' : 'Tambah Reaksi Ruqyah Baharu'}</h3>
              <button onClick={() => { setBukaModalReaksi(false); setReaksiDiedit(null); setFormNamaReaksi(''); setFormKeteranganReaksi(''); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={simpanReaksi}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Nama Reaksi / Simptom:</label>
                  <input type="text" required placeholder="cth: Menggigil Sejuk Kaki Tangan" className={styles.inputField} value={formNamaReaksi} onChange={(e) => setFormNamaReaksi(e.target.value)} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Penerangan Klinikal Ringkas (Pilihan):</label>
                  <textarea rows={2} className={styles.inputField} value={formKeteranganReaksi} onChange={(e) => setFormKeteranganReaksi(e.target.value)} />
                </div>
              </div>
              <div className={styles.modalActions}>
                <button type="button" onClick={() => { setBukaModalReaksi(false); setReaksiDiedit(null); setFormNamaReaksi(''); setFormKeteranganReaksi(''); }} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}>
                  <PlusCircle size={14} /> {reaksiDiedit ? 'Simpan Kemaskini' : 'Tambah Reaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: TAMBAH / EDIT VIDEO TV */}
      {bukaModalVideo && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent} style={{ maxWidth: '520px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{videoDiedit ? 'Kemaskini Video Siaran TV' : 'Tambah Video Siaran TV'}</h3>
              <button onClick={() => { setBukaModalVideo(false); setVideoDiedit(null); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={simpanVideo}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Tajuk / Penerangan Video:</label>
                  <input type="text" required className={styles.inputField} value={formTajukVideo} onChange={(e) => setFormTajukVideo(e.target.value)} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Pautan YouTube atau URL Fail MP4:</label>
                  <input
                    type="text"
                    required
                    className={styles.inputField}
                    value={formUrlVideo}
                    onChange={(e) => {
                      const url = e.target.value;
                      setFormUrlVideo(url);
                      if (url.includes('.mp4')) setFormJenisVideo('mp4');
                      else setFormJenisVideo('youtube');
                    }}
                  />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Jenis Media:</label>
                  <select className={styles.selectField} value={formJenisVideo} onChange={(e: any) => setFormJenisVideo(e.target.value)}>
                    <option value="youtube">YouTube Video</option>
                    <option value="mp4">Fail Video MP4 Terus</option>
                  </select>
                </div>
                <div className={styles.formGroupFull} style={{ backgroundColor: '#0f172a', padding: '1rem', borderRadius: '0.65rem', border: '1px solid #334155' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 500, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                    <Volume2 size={15} /> Had Kelantangan Audio: {formKelantangan}%
                  </label>
                  <input type="range" min="0" max="100" step="5" value={formKelantangan} onChange={(e) => setFormKelantangan(Number(e.target.value))} style={{ width: '100%', cursor: 'pointer', accentColor: '#0284c7' }} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', padding: '0.5rem 0' }}>
                    <input type="checkbox" checked={formLoopVideo} onChange={(e) => setFormLoopVideo(e.target.checked)} style={{ width: '18px', height: '18px', accentColor: '#0284c7' }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#f1f5f9' }}>Ulang video ini sahaja secara berterusan (Loop)?</span>
                  </label>
                </div>
              </div>
              <div className={styles.modalActions} style={{ marginTop: '1.25rem' }}>
                <button type="button" onClick={() => { setBukaModalVideo(false); setVideoDiedit(null); }} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}>
                  <PlusCircle size={14} /> {videoDiedit ? 'Simpan Kemaskini' : 'Tambah Video ke TV'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 7: TAMBAH / EDIT TICKER TV */}
      {bukaModalTicker && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent} style={{ maxWidth: '520px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{tickerDiedit ? 'Kemaskini Mesej Ticker' : 'Tambah Mesej Ticker Baharu'}</h3>
              <button onClick={() => { setBukaModalTicker(false); setTickerDiedit(null); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={simpanTicker}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Teks Maksud / Pengumuman:</label>
                  <textarea rows={2} required className={styles.inputField} value={formTeksMaksud} onChange={(e) => setFormTeksMaksud(e.target.value)} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Teks Arab (Pilihan):</label>
                  <input type="text" dir="rtl" className={styles.inputField} value={formTeksArab} onChange={(e) => setFormTeksArab(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Rujukan:</label>
                  <input type="text" className={styles.inputField} value={formRujukan} onChange={(e) => setFormRujukan(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Kategori:</label>
                  <select className={styles.selectField} value={formKategoriTicker} onChange={(e) => setFormKategoriTicker(e.target.value)}>
                    <option value="makluman">Makluman Pentadbiran</option>
                    <option value="ayat_syifa">Ayat Syifa&apos; &amp; Doa</option>
                    <option value="promosi">Promosi &amp; Hebahan</option>
                  </select>
                </div>
              </div>
              <div className={styles.modalActions} style={{ marginTop: '1.25rem' }}>
                <button type="button" onClick={() => { setBukaModalTicker(false); setTickerDiedit(null); }} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}>
                  <PlusCircle size={14} /> {tickerDiedit ? 'Simpan Kemaskini' : 'Tambah Ticker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 8: LANTIKAN ADMIN */}
      {bukaModalAdmin && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Lantik Pentadbir Baharu</h3>
              <button onClick={() => setBukaModalAdmin(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={ciptaAdminBaharu}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Nama Pentadbir:</label>
                  <input type="text" required className={styles.inputField} value={adminNama} onChange={(e) => setAdminNama(e.target.value)} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>E-mel Log Masuk:</label>
                  <input type="email" required className={styles.inputField} value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Kata Laluan:</label>
                  <input type="password" required className={styles.inputField} value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} />
                </div>
              </div>
              <div className={styles.modalActions}>
                <button type="button" onClick={() => setBukaModalAdmin(false)} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}><UserCheck size={14} /> Sahkan Lantikan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 9: DAFTAR INVENTORI */}
      {bukaModalTambahBahan && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Daftar Item Baharu</h3>
              <button onClick={() => setBukaModalTambahBahan(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={simpanItemBaharu}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Nama Item:</label>
                  <input type="text" required className={styles.inputField} value={formNama} onChange={(e) => setFormNama(e.target.value)} />
                </div>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Kategori atau No. Kod Bar Kilang (Pilihan):</label>
                  <input type="text" placeholder="cth: Air / Minyak, atau imbas nombor barcode kilang (955...)" className={styles.inputField} value={formKategori} onChange={(e) => setFormKategori(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Harga Jualan (RM):</label>
                  <input type="number" step="0.01" required className={styles.inputField} value={formHarga} onChange={(e) => setFormHarga(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Baki Stok:</label>
                  <input type="number" className={styles.inputField} value={formStokAwal} onChange={(e) => setFormStokAwal(e.target.value)} />
                </div>
              </div>
              <div className={styles.modalActions}>
                <button type="button" onClick={() => setBukaModalTambahBahan(false)} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}><PlusCircle size={14} /> Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 10: EDIT ITEM INVENTORI */}
      {itemDiedit && (
        <div className={`${styles.modalOverlay} no-print-modal`}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Kemaskini Item Inventori</h3>
              <button type="button" onClick={() => setItemDiedit(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={simpanKemaskiniItem}>
              <div className={styles.formGridModal}>
                <div className={styles.formGroupFull}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Nama Item:</label>
                  <input type="text" required className={styles.inputField} value={formNama} onChange={(e) => setFormNama(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Kategori / No. Kod Bar:</label>
                  <input type="text" required className={styles.inputField} value={formKategori} onChange={(e) => setFormKategori(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Harga Jualan (RM):</label>
                  <input type="number" step="0.01" required className={styles.inputField} value={formHarga} onChange={(e) => setFormHarga(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Baki Stok Semasa:</label>
                  <input type="number" required className={styles.inputField} value={formStokAwal} onChange={(e) => setFormStokAwal(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Tahap Amaran Stok:</label>
                  <input type="number" required className={styles.inputField} value={formTahapAmaran} onChange={(e) => setFormTahapAmaran(e.target.value)} />
                </div>
              </div>
              <div className={styles.modalActions}>
                <button type="button" onClick={() => setItemDiedit(null)} className={styles.btnCancel}>Batal</button>
                <button type="submit" disabled={memproses} className={styles.btnAction} style={{ fontWeight: 500 }}><Edit size={14} /> Simpan Kemaskini</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}