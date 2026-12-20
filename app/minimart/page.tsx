// app/minimart/page.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ShoppingBag,
  Barcode,
  Plus,
  Minus,
  Trash2,
  QrCode,
  Banknote,
  CheckCircle2,
  Printer,
  RefreshCw,
  Search,
  Camera,
  SwitchCamera,
  X
} from 'lucide-react';

interface BahanPenawar {
  id: string;
  nama_item: string;
  kategori: string;
  harga: number;
  stok_semasa: number;
  tahap_amaran: number;
}

interface ItemTroli {
  id: string;
  nama_item: string;
  harga: number;
  kuantiti: number;
  stok_maks: number;
}

const CORAK_GEOMETRIK_ISLAMIK = `url("data:image/svg+xml,%3Csvg width='72' height='72' viewBox='0 0 72 72' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke-width='1'%3E%3Cpath stroke='%230f766e' stroke-opacity='0.11' d='M36 4L45 27L68 36L45 45L36 68L27 45L4 36L27 27Z'/%3E%3Crect stroke='%230f766e' stroke-opacity='0.09' x='16' y='16' width='40' height='40' transform='rotate(45 36 36)'/%3E%3Crect stroke='%23b48641' stroke-opacity='0.12' x='16' y='16' width='40' height='40'/%3E%3Ccircle stroke='%23b48641' stroke-opacity='0.14' cx='36' cy='36' r='9'/%3E%3C/g%3E%3C/svg%3E")`;

// Ekstrak kod produk sekiranya teks imbasan ialah URL penuh (cth: https://domain.com/minimart?add=MM-001)
function ekstrakKodDaripadaTeks(teksMentah: string): string {
  const bersih = teksMentah.trim();
  if (bersih.includes('add=')) {
    try {
      const url = new URL(bersih);
      const paramAdd = url.searchParams.get('add');
      if (paramAdd) return decodeURIComponent(paramAdd).trim();
    } catch {
      const bahagian = bersih.split('add=')[1];
      if (bahagian) return decodeURIComponent(bahagian.split('&')[0]).trim();
    }
  }
  return bersih;
}

export default function KioskMinimartKoperasi() {
  const [senaraiProduk, setSenaraiProduk] = useState<BahanPenawar[]>([]);
  const [inputImbasan, setInputImbasan] = useState('');
  const [troli, setTroli] = useState<ItemTroli[]>([]);
  const [noICPesakit, setNoICPesakit] = useState('');
  const [kaedahBayaran, setKaedahBayaran] = useState<'duitnow_qr' | 'tunai'>('duitnow_qr');
  const [bukaModalBayar, setBukaModalBayar] = useState(false);
  const [memproses, setMemproses] = useState(false);
  const [resitSelesai, setResitSelesai] = useState<any | null>(null);
  const [qrImejGagal, setQrImejGagal] = useState(false);

  // State Pengimbas Kamera
  const [bukaKamera, setBukaKamera] = useState(false);
  const [arahKamera, setArahKamera] = useState<'environment' | 'user'>('environment');
  const [mesejKamera, setMesejKamera] = useState<string>('Halakan QR Code atau Barcode produk ke dalam bingkai kamera...');
  const [ralatKamera, setRalatKamera] = useState<string | null>(null);

  const inputScannerRef = useRef<HTMLInputElement | null>(null);
  const html5QrRef = useRef<any>(null);
  const senaraiProdukRef = useRef<BahanPenawar[]>([]);
  const imbasanTerakhirRef = useRef<{ kod: string; masa: number }>({ kod: '', masa: 0 });
  const sudahProsesUrlAddRef = useRef<boolean>(false);

  useEffect(() => {
    senaraiProdukRef.current = senaraiProduk;
  }, [senaraiProduk]);

  const mainkanBunyiBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1050, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch {}
  };

  const muatProduk = async () => {
    const { data } = await supabase
      .from('bahan_penawar')
      .select('*')
      .order('nama_item', { ascending: true });
    if (data) setSenaraiProduk(data);
  };

  useEffect(() => {
    muatProduk();
    const saluran = supabase
      .channel('minimart_stok_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bahan_penawar' }, () => muatProduk())
      .subscribe();

    return () => {
      supabase.removeChannel(saluran);
    };
  }, []);

  // Selari sepenuhnya dengan dapatkanKodImbasanProduk di app/admin/page.tsx
  const dapatkanKodProduk = (item: BahanPenawar, index: number): string => {
    const kat = (item.kategori || '').trim();
    if (/^\d{6,14}$/.test(kat)) {
      return kat;
    }
    return `MM-${String(index + 1).padStart(3, '0')}`;
  };

  const tambahKeTroli = useCallback((produk: BahanPenawar): boolean => {
    if (produk.stok_semasa <= 0) {
      alert(`Maaf, ${produk.nama_item} telah kehabisan stok.`);
      return false;
    }

    let berjayaTambah = true;
    setTroli((prev) => {
      const sediaAda = prev.find((i) => i.id === produk.id);
      if (sediaAda) {
        if (sediaAda.kuantiti >= produk.stok_semasa) {
          alert(`Maaf, baki stok bagi ${produk.nama_item} hanya tinggal ${produk.stok_semasa} unit.`);
          berjayaTambah = false;
          return prev;
        }
        return prev.map((i) =>
          i.id === produk.id ? { ...i, kuantiti: i.kuantiti + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: produk.id,
          nama_item: produk.nama_item,
          harga: Number(produk.harga),
          kuantiti: 1,
          stok_maks: produk.stok_semasa
        }
      ];
    });
    return berjayaTambah;
  }, []);

  const prosesKodDiimbas = useCallback((teksMentah: string, dariKamera = false): boolean => {
    const kodDiekstrak = ekstrakKodDaripadaTeks(teksMentah).toLowerCase();
    if (!kodDiekstrak) return false;

    const senarai = senaraiProdukRef.current;
    const padanan = senarai.find((p, idx) => {
      const kodRasmi = dapatkanKodProduk(p, idx).toLowerCase();
      const kodUrutan = `mm-${String(idx + 1).padStart(3, '0')}`;
      return (
        kodRasmi === kodDiekstrak ||
        kodUrutan === kodDiekstrak ||
        p.id.toLowerCase() === kodDiekstrak ||
        (p.kategori && p.kategori.toLowerCase() === kodDiekstrak) ||
        p.nama_item.toLowerCase() === kodDiekstrak ||
        (!dariKamera && p.nama_item.toLowerCase().includes(kodDiekstrak))
      );
    });

    if (padanan) {
      const ok = tambahKeTroli(padanan);
      if (ok) {
        mainkanBunyiBeep();
        if (dariKamera) {
          setMesejKamera(`✓ Ditambah: ${padanan.nama_item} (RM ${Number(padanan.harga).toFixed(2)})`);
        }
      }
      return ok;
    } else {
      if (dariKamera) {
        setMesejKamera(`⚠ Kod "${kodDiekstrak.toUpperCase()}" tiada dalam katalog inventori.`);
      } else {
        alert(`Produk dengan kod / nama "${teksMentah}" tidak ditemui.`);
      }
      return false;
    }
  }, [tambahKeTroli]);

  // Auto-tambah ke bakul jika dibuka melalui imbasan kamera biasa telefon (?add=MM-001)
  useEffect(() => {
    if (senaraiProduk.length === 0 || sudahProsesUrlAddRef.current) return;
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const kodDariUrl = params.get('add');
    if (kodDariUrl) {
      sudahProsesUrlAddRef.current = true;
      prosesKodDiimbas(kodDariUrl, true);
      // Bersihkan parameter ?add= supaya tidak ditambah berulang kali apabila refresh
      window.history.replaceState({}, '', '/minimart');
    }
  }, [senaraiProduk, prosesKodDiimbas]);

  // Pengurusan Hidup/Mati Kamera Pengimbas (Sokong QR + Barcode 1D Penuh)
  const hentikanKamera = useCallback(async () => {
    if (html5QrRef.current) {
      try {
        if (html5QrRef.current.isScanning) {
          await html5QrRef.current.stop();
        }
        await html5QrRef.current.clear();
      } catch {}
      html5QrRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!bukaKamera) {
      hentikanKamera();
      return;
    }

    let dibatalkan = false;
    setRalatKamera(null);
    setMesejKamera('Membuka kamera peranti...');

    const mulakanImbasanKamera = async () => {
      try {
        const modul = await import('html5-qrcode');
        if (dibatalkan) return;

        await hentikanKamera();

        const Html5Qrcode = modul.Html5Qrcode;
        const Formats = modul.Html5QrcodeSupportedFormats;

        const pengimbas = new Html5Qrcode('kotak-kamera-minimart', {
          formatsToSupport: [
            Formats.QR_CODE,
            Formats.CODE_128,
            Formats.EAN_13,
            Formats.EAN_8,
            Formats.CODE_39,
            Formats.UPC_A
          ],
          verbose: false
        });
        html5QrRef.current = pengimbas;

        await pengimbas.start(
          { facingMode: arahKamera },
          {
            fps: 15,
            qrbox: { width: 250, height: 200 }
          },
          (decodedText: string) => {
            const sekarang = Date.now();
            if (
              imbasanTerakhirRef.current.kod === decodedText &&
              sekarang - imbasanTerakhirRef.current.masa < 1400
            ) {
              return;
            }
            imbasanTerakhirRef.current = { kod: decodedText, masa: sekarang };
            prosesKodDiimbas(decodedText, true);
          },
          () => {}
        );

        if (!dibatalkan) {
          setMesejKamera('Kamera aktif — halakan QR Code atau Barcode produk ke dalam bingkai.');
        }
      } catch (err: any) {
        if (!dibatalkan) {
          const msg = String(err?.message || err || '');
          if (msg.includes('Cannot find module') || msg.includes('html5-qrcode')) {
            setRalatKamera('Pakej kamera belum dipasang. Sila jalankan "npm install html5-qrcode" di Terminal VS Code.');
          } else {
            setRalatKamera('Tidak dapat mengakses kamera. Pastikan kebenaran kamera (Allow Camera) dibenarkan pada pelayar web.');
          }
        }
      }
    };

    const timer = setTimeout(mulakanImbasanKamera, 180);

    return () => {
      dibatalkan = true;
      clearTimeout(timer);
      hentikanKamera();
    };
  }, [bukaKamera, arahKamera, hentikanKamera, prosesKodDiimbas]);

  const kurangkanDariTroli = (id: string) => {
    setTroli((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, kuantiti: i.kuantiti - 1 } : i))
        .filter((i) => i.kuantiti > 0)
    );
  };

  const buangDariTroli = (id: string) => {
    setTroli((prev) => prev.filter((i) => i.id !== id));
  };

  const tanganiImbasKodBar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputImbasan.trim()) return;
    prosesKodDiimbas(inputImbasan, false);
    setInputImbasan('');
    inputScannerRef.current?.focus();
  };

  const jumlahKeseluruhan = troli.reduce((sum, item) => sum + item.harga * item.kuantiti, 0);
  const jumlahUnit = troli.reduce((sum, item) => sum + item.kuantiti, 0);

  const cetakResit80mm = () => {
    if (typeof window === 'undefined') return;
    window.focus();
    window.print();
  };

  useEffect(() => {
    if (!resitSelesai) return;
    const t = setTimeout(() => {
      cetakResit80mm();
    }, 450);
    return () => clearTimeout(t);
  }, [resitSelesai]);

  const resetTransaksiBaharu = () => {
    setTroli([]);
    setNoICPesakit('');
    setInputImbasan('');
    setBukaModalBayar(false);
    setBukaKamera(false);
    setResitSelesai(null);
    muatProduk();
    setTimeout(() => inputScannerRef.current?.focus(), 200);
  };

  const sahkanBayaranMinimart = async () => {
    if (troli.length === 0) return;
    setMemproses(true);

    try {
      let pesakitId: string | null = null;
      let namaPelanggan = 'Pelanggan Minimart Koperasi';

      if (noICPesakit.trim()) {
        const { data: pData } = await supabase
          .from('pesakit')
          .select('id, nama')
          .eq('no_ic', noICPesakit.trim())
          .maybeSingle();
        if (pData) {
          pesakitId = pData.id;
          namaPelanggan = pData.nama;
        }
      }

      const tarikhMY = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kuala_Lumpur',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
      const kodTarikh = tarikhMY.replace(/-/g, '');
      const rawak = String(Math.floor(1000 + Math.random() * 9000));
      const noResit = `MM-${kodTarikh}-${rawak}`;

      for (const item of troli) {
        const { data: stokTerkini } = await supabase
          .from('bahan_penawar')
          .select('stok_semasa')
          .eq('id', item.id)
          .single();

        const bakiAsal = stokTerkini ? Number(stokTerkini.stok_semasa) : item.stok_maks;
        const bakiBaharu = Math.max(0, bakiAsal - item.kuantiti);

        const { error: errStok } = await supabase
          .from('bahan_penawar')
          .update({ stok_semasa: bakiBaharu })
          .eq('id', item.id);
        if (errStok) throw errStok;

        await supabase.from('inventori_log').insert({
          bahan_id: item.id,
          jenis_pergerakan: 'keluar',
          kuantiti: item.kuantiti,
          baki_selepas: bakiBaharu,
          catatan: `Minimart Koperasi (${noResit})`
        });
      }

      const ringkasanItem = troli.map((t) => `${t.nama_item} x${t.kuantiti}`).join(', ');

      const payloadPenuh: any = {
        no_resit: noResit,
        pesakit_id: pesakitId,
        jumlah: jumlahKeseluruhan,
        kaedah_bayaran: kaedahBayaran,
        jenis_transaksi: 'masuk',
        catatan: `Minimart Koperasi: ${ringkasanItem}`
      };

      const { error: errLejarPenuh } = await supabase.from('lejar_kewangan').insert(payloadPenuh);

      if (errLejarPenuh) {
        const payloadAsas: any = {
          no_resit: noResit,
          jumlah: jumlahKeseluruhan,
          kaedah_bayaran: kaedahBayaran
        };
        if (pesakitId) payloadAsas.pesakit_id = pesakitId;

        const { error: errLejarAsas } = await supabase.from('lejar_kewangan').insert(payloadAsas);
        if (errLejarAsas) throw errLejarAsas;
      }

      setBukaModalBayar(false);
      setBukaKamera(false);
      setResitSelesai({
        no_resit: noResit,
        pelanggan: namaPelanggan,
        kaedah: kaedahBayaran === 'duitnow_qr' ? 'DuitNow QR' : 'Tunai (Tabung Koperasi)',
        tarikh: new Date().toLocaleDateString('ms-MY', { timeZone: 'Asia/Kuala_Lumpur' }),
        masa: new Date().toLocaleTimeString('ms-MY', {
          timeZone: 'Asia/Kuala_Lumpur',
          hour: '2-digit',
          minute: '2-digit'
        }),
        items: [...troli],
        jumlah: jumlahKeseluruhan
      });
    } catch (err: any) {
      alert('Ralat merekodkan transaksi Minimart: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const produkDitapis = senaraiProduk
    .map((p, indexAsal) => ({ p, kodBar: dapatkanKodProduk(p, indexAsal) }))
    .filter(({ p, kodBar }) => {
      if (p.stok_semasa <= 0) return false;
      if (!inputImbasan.trim()) return true;
      const c = inputImbasan.toLowerCase();
      return (
        p.nama_item.toLowerCase().includes(c) ||
        (p.kategori && p.kategori.toLowerCase().includes(c)) ||
        kodBar.toLowerCase().includes(c)
      );
    });

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        #resit-minimart-80mm {
          display: none;
        }
        @media print {
          @page {
            size: 72mm auto;
            margin: 0mm;
          }
          html, body {
            width: 72mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          .no-print {
            display: none !important;
          }
          #resit-minimart-80mm {
            display: block !important;
            width: 70mm !important;
            margin: 0 auto !important;
            padding: 2.5mm 1.5mm !important;
            font-family: Arial, Helvetica, sans-serif !important;
            color: #000000 !important;
            background: #ffffff !important;
            box-sizing: border-box !important;
          }
        }
      `}} />

      {resitSelesai && (
        <div id="resit-minimart-80mm">
          <div style={{ textAlign: 'center', fontWeight: 900, fontSize: '10.5pt', lineHeight: 1.2 }}>
            MINIMART KOPERASI<br />PUSAT RAWATAN DARUSSYIFA&apos;
          </div>
          <div style={{ textAlign: 'center', fontSize: '8pt', marginTop: '1mm', marginBottom: '2mm' }}>
            Resit Belian Layan Diri Rasmi
          </div>

          <div style={{ borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '1.5mm 0', fontSize: '8pt', lineHeight: 1.35 }}>
            <div>No. Resit: <strong>{resitSelesai.no_resit}</strong></div>
            <div>Tarikh: {resitSelesai.tarikh} {resitSelesai.masa}</div>
            <div>Pelanggan: {resitSelesai.pelanggan}</div>
            <div>Bayaran: <strong>{resitSelesai.kaedah}</strong></div>
          </div>

          <div style={{ padding: '2mm 0', fontSize: '8.2pt' }}>
            {resitSelesai.items.map((it: ItemTroli) => (
              <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1mm' }}>
                <span style={{ maxWidth: '46mm', wordBreak: 'break-word' }}>
                  {it.nama_item} x{it.kuantiti}
                </span>
                <strong>RM {(it.harga * it.kuantiti).toFixed(2)}</strong>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid #000', borderBottom: '1px solid #000', padding: '1.5mm 0', display: 'flex', justifyContent: 'space-between', fontSize: '10pt', fontWeight: 900 }}>
            <span>JUMLAH</span>
            <span>RM {Number(resitSelesai.jumlah).toFixed(2)}</span>
          </div>

          <div style={{ textAlign: 'center', fontSize: '7.8pt', marginTop: '2.5mm', lineHeight: 1.3 }}>
            Terima kasih atas pembelian anda.<br />Semoga dikurniakan kesembuhan.
          </div>
          <div style={{ textAlign: 'center', paddingTop: '3mm', fontSize: '7.5pt' }}>
            --------------------------------
          </div>
        </div>
      )}

      <div
        className="no-print"
        style={{
          minHeight: '100vh',
          backgroundColor: '#eef6f5',
          backgroundImage: `radial-gradient(circle at top, rgba(255, 255, 255, 0.78) 0%, rgba(238, 246, 245, 0.5) 60%, rgba(214, 236, 232, 0.7) 100%), ${CORAK_GEOMETRIK_ISLAMIK}`,
          color: '#0f172a',
          padding: '1.25rem',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}
      >
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          {/* BAR ATAS */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
              <Link href="/" style={{ color: '#0f766e', fontSize: '0.85rem', fontWeight: 700, textDecoration: 'none' }}>
                ← Menu Utama
              </Link>
              <div style={{ height: '18px', width: '1px', backgroundColor: '#cbd5e1' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingBag size={22} color="#0d9488" />
                <div>
                  <h1 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                    Minimart Koperasi Darussyifa&apos; (Layan Diri)
                  </h1>
                  <p style={{ margin: 0, fontSize: '0.76rem', color: '#475569' }}>
                    1. Imbas QR / Barcode (Kamera / USB) atau sentuh produk &nbsp;→&nbsp; 2. Semak bakul &nbsp;→&nbsp; 3. Bayar DuitNow QR
                  </p>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setBukaKamera((prev) => !prev)}
                style={{
                  backgroundColor: bukaKamera ? '#dc2626' : '#059669',
                  border: 'none',
                  color: '#ffffff',
                  borderRadius: '0.5rem',
                  padding: '0.5rem 0.9rem',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)'
                }}
              >
                {bukaKamera ? <X size={15} /> : <Camera size={15} />}
                {bukaKamera ? 'Tutup Kamera' : 'Imbas Guna Kamera'}
              </button>

              <button
                type="button"
                onClick={muatProduk}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #cbd5e1',
                  color: '#0f766e',
                  borderRadius: '0.5rem',
                  padding: '0.48rem 0.8rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <RefreshCw size={14} /> Segar Stok
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
            {/* LAJUR KIRI */}
            <div style={{
              gridColumn: 'span 1',
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              border: '1.5px solid rgba(13, 148, 136, 0.22)',
              borderTop: '4px solid #0d9488',
              borderRadius: '1rem',
              padding: '1.25rem',
              boxShadow: '0 12px 30px -10px rgba(15, 76, 92, 0.12)'
            }}>
              {bukaKamera && (
                <div style={{
                  backgroundColor: '#0f172a',
                  color: '#f8fafc',
                  borderRadius: '0.85rem',
                  padding: '0.9rem',
                  marginBottom: '1.1rem',
                  border: '2px solid #10b981'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Camera size={16} /> Pengimbas Kamera QR / Barcode Aktif
                    </span>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        onClick={() => setArahKamera((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                        style={{
                          backgroundColor: '#1e293b',
                          color: '#38bdf8',
                          border: '1px solid #334155',
                          borderRadius: '0.4rem',
                          padding: '0.3rem 0.6rem',
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.3rem'
                        }}
                      >
                        <SwitchCamera size={13} /> {arahKamera === 'environment' ? 'Tukar ke Kamera Hadapan' : 'Tukar ke Kamera Belakang'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBukaKamera(false)}
                        style={{
                          backgroundColor: '#7f1d1d',
                          color: '#fecaca',
                          border: 'none',
                          borderRadius: '0.4rem',
                          padding: '0.3rem 0.6rem',
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Tutup
                      </button>
                    </div>
                  </div>

                  {ralatKamera ? (
                    <div style={{
                      backgroundColor: '#450a0a',
                      border: '1px solid #dc2626',
                      color: '#fecaca',
                      padding: '0.85rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.8rem',
                      lineHeight: 1.4
                    }}>
                      {ralatKamera}
                    </div>
                  ) : (
                    <>
                      <div
                        id="kotak-kamera-minimart"
                        style={{
                          width: '100%',
                          maxWidth: '420px',
                          margin: '0 auto',
                          borderRadius: '0.6rem',
                          overflow: 'hidden',
                          backgroundColor: '#020617'
                        }}
                      />
                      <div style={{
                        marginTop: '0.6rem',
                        textAlign: 'center',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: mesejKamera.startsWith('✓') ? '#34d399' : mesejKamera.startsWith('⚠') ? '#fbbf24' : '#cbd5e1'
                      }}>
                        {mesejKamera}
                      </div>
                    </>
                  )}
                </div>
              )}

              <form onSubmit={tanganiImbasKodBar} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.1rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: '1 1 220px' }}>
                  <Barcode size={18} color="#0d9488" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    ref={inputScannerRef}
                    type="text"
                    autoFocus
                    placeholder="Imbas USB Scanner (cth: MM-001) atau taip nama penawar..."
                    value={inputImbasan}
                    onChange={(e) => setInputImbasan(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#f8fbfb',
                      border: '1.5px solid #0d9488',
                      borderRadius: '0.6rem',
                      padding: '0.75rem 0.9rem 0.75rem 2.5rem',
                      fontSize: '0.9rem',
                      color: '#0f172a',
                      fontWeight: 600,
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#0d9488',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '0.6rem',
                    padding: '0.75rem 1.1rem',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <Search size={16} /> Tambah
                </button>
              </form>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: '0.85rem' }}>
                {produkDitapis.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                    Tiada produk ditemui atau stok sedang dikemaskini.
                  </div>
                ) : (
                  produkDitapis.map(({ p: item, kodBar }) => {
                    const dalamTroli = troli.find((t) => t.id === item.id);

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (tambahKeTroli(item)) mainkanBunyiBeep();
                        }}
                        style={{
                          backgroundColor: dalamTroli ? '#ecfdf5' : '#f8fbfb',
                          border: dalamTroli ? '2px solid #059669' : '1px solid #cce3e1',
                          borderRadius: '0.75rem',
                          padding: '0.95rem',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '0.6rem'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                            <span style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              fontFamily: 'monospace',
                              backgroundColor: '#e2e8f0',
                              color: '#334155',
                              padding: '0.12rem 0.4rem',
                              borderRadius: '0.3rem'
                            }}>
                              {kodBar}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: item.stok_semasa <= item.tahap_amaran ? '#d97706' : '#0f766e', fontWeight: 700 }}>
                              Stok: {item.stok_semasa}
                            </span>
                          </div>
                          <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f172a', lineHeight: 1.3 }}>
                            {item.nama_item}
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.4rem', borderTop: '1px dashed #cbd5e1' }}>
                          <span style={{ fontWeight: 900, fontSize: '1.02rem', color: '#0f766e' }}>
                            RM {Number(item.harga).toFixed(2)}
                          </span>
                          <span style={{
                            backgroundColor: dalamTroli ? '#059669' : '#0d9488',
                            color: '#ffffff',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            padding: '0.25rem 0.55rem',
                            borderRadius: '0.4rem'
                          }}>
                            {dalamTroli ? `✓ ${dalamTroli.kuantiti} unit` : '+ Ambil'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* LAJUR KANAN: BAKUL BELIAN & BAYARAN */}
            <div style={{
              backgroundColor: 'rgba(255, 255, 255, 0.98)',
              border: '1.5px solid rgba(13, 148, 136, 0.25)',
              borderTop: '4px solid #059669',
              borderRadius: '1rem',
              padding: '1.25rem',
              boxShadow: '0 12px 30px -10px rgba(15, 76, 92, 0.14)',
              position: 'sticky',
              top: '1rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
                  Bakul Belian Anda ({jumlahUnit} unit)
                </h2>
                {troli.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTroli([])}
                    style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Kosongkan
                  </button>
                )}
              </div>

              {troli.length === 0 ? (
                <div style={{
                  backgroundColor: '#f8fbfb',
                  border: '1px dashed #cbd5e1',
                  borderRadius: '0.75rem',
                  padding: '2.2rem 1rem',
                  textAlign: 'center',
                  color: '#64748b',
                  fontSize: '0.84rem',
                  marginBottom: '1rem'
                }}>
                  Belum ada produk diambil.<br />Klik <strong>Imbas Guna Kamera</strong> di atas, imbas USB scanner, atau sentuh kad produk.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '300px', overflowY: 'auto', marginBottom: '1rem' }}>
                  {troli.map((it) => (
                    <div
                      key={it.id}
                      style={{
                        backgroundColor: '#f8fbfb',
                        border: '1px solid #e2e8f0',
                        borderRadius: '0.6rem',
                        padding: '0.65rem 0.75rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>{it.nama_item}</div>
                        <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                          RM {it.harga.toFixed(2)} × {it.kuantiti} = <strong style={{ color: '#0f766e' }}>RM {(it.harga * it.kuantiti).toFixed(2)}</strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <button
                          type="button"
                          onClick={() => kurangkanDariTroli(it.id)}
                          style={{ width: '28px', height: '28px', borderRadius: '0.35rem', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Minus size={13} />
                        </button>
                        <span style={{ minWidth: '22px', textAlign: 'center', fontWeight: 800, fontSize: '0.88rem' }}>
                          {it.kuantiti}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const asal = senaraiProduk.find((p) => p.id === it.id);
                            if (asal) tambahKeTroli(asal);
                          }}
                          style={{ width: '28px', height: '28px', borderRadius: '0.35rem', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Plus size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => buangDariTroli(it.id)}
                          style={{ width: '28px', height: '28px', borderRadius: '0.35rem', border: 'none', background: '#fee2e2', color: '#dc2626', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '0.15rem' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginBottom: '0.9rem' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                  No. Kad Pengenalan Pesakit (Pilihan — untuk pautan resit):
                </label>
                <input
                  type="text"
                  placeholder="Kosongkan jika belian terus tanpa IC"
                  value={noICPesakit}
                  onChange={(e) => setNoICPesakit(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '0.45rem',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.82rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                  Pilih Kaedah Pembayaran:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setKaedahBayaran('duitnow_qr')}
                    style={{
                      backgroundColor: kaedahBayaran === 'duitnow_qr' ? '#ecfdf5' : '#ffffff',
                      border: kaedahBayaran === 'duitnow_qr' ? '2px solid #059669' : '1px solid #cbd5e1',
                      color: '#0f172a',
                      borderRadius: '0.55rem',
                      padding: '0.6rem',
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <QrCode size={16} color="#059669" /> DuitNow QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setKaedahBayaran('tunai')}
                    style={{
                      backgroundColor: kaedahBayaran === 'tunai' ? '#ecfdf5' : '#ffffff',
                      border: kaedahBayaran === 'tunai' ? '2px solid #059669' : '1px solid #cbd5e1',
                      color: '#0f172a',
                      borderRadius: '0.55rem',
                      padding: '0.6rem',
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <Banknote size={16} color="#0284c7" /> Tunai (Peti)
                  </button>
                </div>
              </div>

              <div style={{
                backgroundColor: '#0f4c5c',
                color: '#ffffff',
                borderRadius: '0.75rem',
                padding: '0.9rem 1rem',
                marginBottom: '0.85rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Jumlah Perlu Dibayar</span>
                <span style={{ fontSize: '1.5rem', fontWeight: 900 }}>RM {jumlahKeseluruhan.toFixed(2)}</span>
              </div>

              <button
                type="button"
                disabled={troli.length === 0 || memproses}
                onClick={() => {
                  setBukaKamera(false);
                  setBukaModalBayar(true);
                }}
                style={{
                  width: '100%',
                  backgroundColor: troli.length === 0 ? '#94a3b8' : '#059669',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.65rem',
                  padding: '0.95rem',
                  fontSize: '1rem',
                  fontWeight: 800,
                  cursor: troli.length === 0 ? 'not-allowed' : 'pointer',
                  boxShadow: troli.length === 0 ? 'none' : '0 6px 16px rgba(5, 150, 105, 0.28)'
                }}
              >
                Teruskan Pembayaran &amp; Cetak Resit →
              </button>
            </div>
          </div>
        </div>

        {/* MODAL IMBAS DUITNOW QR / TUNAI */}
        {bukaModalBayar && (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '1rem',
            zIndex: 100
          }}>
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '1rem',
              width: '100%',
              maxWidth: '390px',
              padding: '1.5rem',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.45)'
            }}>
              <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                {kaedahBayaran === 'duitnow_qr' ? 'Imbas Kod DuitNow QR Koperasi' : 'Masukkan Tunai Tepat ke Peti Koperasi'}
              </h3>
              <p style={{ margin: '0 0 0.9rem 0', fontSize: '0.8rem', color: '#475569' }}>
                Jumlah Bayaran: <strong style={{ color: '#059669', fontSize: '1.15rem' }}>RM {jumlahKeseluruhan.toFixed(2)}</strong>
              </p>

              {kaedahBayaran === 'duitnow_qr' ? (
                <div style={{
                  border: '2px solid #e11d48',
                  backgroundColor: '#fff1f2',
                  borderRadius: '0.85rem',
                  padding: '1rem',
                  marginBottom: '1rem'
                }}>
                  {!qrImejGagal ? (
                    <img
                      src="/duitnow-qr.png"
                      alt="DuitNow QR Minimart Koperasi"
                      onError={() => setQrImejGagal(true)}
                      style={{ width: '190px', height: '190px', objectFit: 'contain', margin: '0 auto', display: 'block', borderRadius: '0.5rem', background: '#fff' }}
                    />
                  ) : (
                    <div style={{ width: '180px', height: '180px', margin: '0 auto', backgroundColor: '#ffffff', borderRadius: '0.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px dashed #e11d48' }}>
                      <QrCode size={105} color="#be123c" />
                      <span style={{ fontSize: '0.68rem', color: '#be123c', fontWeight: 700, marginTop: '0.25rem' }}>
                        Letak fail /public/duitnow-qr.png
                      </span>
                    </div>
                  )}
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#9f1239', marginTop: '0.6rem' }}>
                    Sila imbas menggunakan aplikasi Bank / Touch &apos;n Go / MAE dan tekan butang pengesahan di bawah.
                  </div>
                </div>
              ) : (
                <div style={{
                  border: '1.5px solid #0284c7',
                  backgroundColor: '#f0f9ff',
                  borderRadius: '0.85rem',
                  padding: '1.2rem',
                  marginBottom: '1rem',
                  fontSize: '0.84rem',
                  color: '#0c4a6e',
                  fontWeight: 600
                }}>
                  Sila masukkan wang tunai berjumlah <strong>RM {jumlahKeseluruhan.toFixed(2)}</strong> ke dalam Tabung / Peti Tunai Minimart Koperasi sebelum menekan butang Sahkan.
                </div>
              )}

              <button
                type="button"
                disabled={memproses}
                onClick={sahkanBayaranMinimart}
                style={{
                  width: '100%',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.6rem',
                  padding: '0.85rem',
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  marginBottom: '0.5rem'
                }}
              >
                {memproses ? 'Merekodkan Stok & Resit...' : '✓ Saya Telah Membayar — Cetak Resit'}
              </button>

              <button
                type="button"
                disabled={memproses}
                onClick={() => setBukaModalBayar(false)}
                style={{
                  width: '100%',
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  border: '1px solid #cbd5e1',
                  borderRadius: '0.6rem',
                  padding: '0.65rem',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Kembali Semak Bakul
              </button>
            </div>
          </div>
        )}

        {/* MODAL SELESAI & CETAK SEMULA RESIT */}
        {resitSelesai && (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '1rem',
            zIndex: 110
          }}>
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '1rem',
              width: '100%',
              maxWidth: '340px',
              padding: '1.4rem',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.45)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.4rem', color: '#059669', fontWeight: 800, fontSize: '0.95rem', marginBottom: '0.35rem' }}>
                <CheckCircle2 size={22} /> Pembelian Direkodkan!
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
                No. Resit: <strong>{resitSelesai.no_resit}</strong>
              </div>

              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.6rem', padding: '0.75rem', marginBottom: '1rem', fontSize: '0.82rem', textAlign: 'left' }}>
                {resitSelesai.items.map((it: ItemTroli) => (
                  <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                    <span>{it.nama_item} × {it.kuantiti}</span>
                    <strong>RM {(it.harga * it.kuantiti).toFixed(2)}</strong>
                  </div>
                ))}
                <div style={{ borderTop: '1px dashed #cbd5e1', marginTop: '0.45rem', paddingTop: '0.45rem', display: 'flex', justifyContent: 'space-between', fontWeight: 900, color: '#0f766e' }}>
                  <span>JUMLAH</span>
                  <span>RM {Number(resitSelesai.jumlah).toFixed(2)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={cetakResit80mm}
                style={{
                  width: '100%',
                  backgroundColor: '#0d9488',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.55rem',
                  padding: '0.7rem',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  marginBottom: '0.5rem'
                }}
              >
                <Printer size={16} /> Cetak Semula Resit 80mm
              </button>

              <button
                type="button"
                onClick={resetTransaksiBaharu}
                style={{
                  width: '100%',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.55rem',
                  padding: '0.7rem',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                Selesai — Pelanggan Seterusnya
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}