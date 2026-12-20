'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { 
  Search, 
  UserCheck, 
  UserPlus, 
  Accessibility, 
  Car, 
  RefreshCw, 
  Stethoscope, 
  Sparkles,
  Printer,
  CheckCircle2
} from 'lucide-react';
import Link from 'next/link';

interface Perawat {
  id: string;
  nama: string;
  no_bilik: string;
}

interface Pesakit {
  id: string;
  nama: string;
  no_ic: string;
  no_telefon: string;
  alamat?: string;
  perlu_kerusi_roda?: boolean;
  catatan_mobiliti?: string;
}

// Corak Geometri Islamik (Bintang 8 Penjuru & Motif Halus - Ringan & Tajam)
const CORAK_GEOMETRIK_ISLAMIK = `url("data:image/svg+xml,%3Csvg width='72' height='72' viewBox='0 0 72 72' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke-width='1'%3E%3Cpath stroke='%230f766e' stroke-opacity='0.11' d='M36 4L45 27L68 36L45 45L36 68L27 45L4 36L27 27Z'/%3E%3Crect stroke='%230f766e' stroke-opacity='0.09' x='16' y='16' width='40' height='40' transform='rotate(45 36 36)'/%3E%3Crect stroke='%23b48641' stroke-opacity='0.12' x='16' y='16' width='40' height='40'/%3E%3Ccircle stroke='%23b48641' stroke-opacity='0.14' cx='36' cy='36' r='9'/%3E%3Cpath stroke='%230f766e' stroke-opacity='0.07' d='M0 0L16 16M72 0L56 16M0 72L16 56M72 72L56 56'/%3E%3C/g%3E%3C/svg%3E")`;

export default function PendaftaranKiosk() {
  const [carianIC, setCarianIC] = useState('');
  const [sedangSemak, setSedangSemak] = useState(false);

  const [statusSemakan, setStatusSemakan] = useState<'mula' | 'ditemui' | 'baharu'>('mula');
  const [pesakitDitemui, setPesakitDitemui] = useState<Pesakit | null>(null);

  const [nama, setNama] = useState('');
  const [noIC, setNoIC] = useState('');
  const [noTelefon, setNoTelefon] = useState('');
  const [alamat, setAlamat] = useState('');

  const [perluWheelchair, setPerluWheelchair] = useState(false);
  const [noPlatKereta, setNoPlatKereta] = useState('');
  const [catatanMobiliti, setCatatanMobiliti] = useState('Tidak boleh berjalan / Lumpuh');

  const [senaraiPerawat, setSenaraiPerawat] = useState<Perawat[]>([]);
  const [pilihTabibKhusus, setPilihTabibKhusus] = useState(false);
  const [perawatDipilih, setPerawatDipilih] = useState<string>('');

  const [memproses, setMemproses] = useState(false);
  const [tiketSelesai, setTiketSelesai] = useState<any | null>(null);
  const timerTutupRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Muat Senarai Perawat Aktif
  useEffect(() => {
    const muatPerawat = async () => {
      const { data } = await supabase
        .from('perawat')
        .select('*')
        .eq('status_aktif', true)
        .order('id', { ascending: true });

      if (data && data.length > 0) {
        setSenaraiPerawat(data);
        setPerawatDipilih(data[0].id);
      }
    };
    muatPerawat();
  }, []);

  const semakSemula = () => {
    if (timerTutupRef.current) {
      clearTimeout(timerTutupRef.current);
      timerTutupRef.current = null;
    }
    setTiketSelesai(null);
    setStatusSemakan('mula');
    setPesakitDitemui(null);
    setCarianIC('');
    setNama('');
    setNoIC('');
    setNoTelefon('');
    setAlamat('');
    setPerluWheelchair(false);
    setNoPlatKereta('');
    setPilihTabibKhusus(false);
  };

  // 2. Fungsi Cetakan Terus Thermal 80mm
  const cetakResitThermal80mm = () => {
    if (typeof window === 'undefined') return;
    window.focus();
    window.print();
  };

  // Cetuskan cetakan secara automatik selepas slip #slip-thermal-80mm selesai dipaparkan dalam DOM
  useEffect(() => {
    if (!tiketSelesai) return;

    const timerCetak = setTimeout(() => {
      cetakResitThermal80mm();
    }, 400);

    const selepasCetak = () => {
      setTimeout(() => {
        semakSemula();
      }, 700);
    };

    window.addEventListener('afterprint', selepasCetak);

    if (timerTutupRef.current) clearTimeout(timerTutupRef.current);
    timerTutupRef.current = setTimeout(() => {
      semakSemula();
    }, 8000);

    return () => {
      clearTimeout(timerCetak);
      window.removeEventListener('afterprint', selepasCetak);
    };
  }, [tiketSelesai]);

  // 3. Semak No. IC Sahaja
  const tanganiSemakan = async (e: React.FormEvent) => {
    e.preventDefault();
    const bersihIC = carianIC.trim();
    if (!bersihIC) {
      alert('Sila masukkan No. Kad Pengenalan untuk semakan.');
      return;
    }

    setSedangSemak(true);
    try {
      const { data, error } = await supabase
        .from('pesakit')
        .select('*')
        .eq('no_ic', bersihIC)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setPesakitDitemui(data);
        setNama(data.nama);
        setNoIC(data.no_ic);
        setNoTelefon(data.no_telefon);
        setAlamat(data.alamat || '');
        setPerluWheelchair(Boolean(data.perlu_kerusi_roda));
        if (data.catatan_mobiliti) setCatatanMobiliti(data.catatan_mobiliti);
        setStatusSemakan('ditemui');
      } else {
        setPesakitDitemui(null);
        setNoIC(bersihIC);
        setNama('');
        setNoTelefon('');
        setAlamat('');
        setPerluWheelchair(false);
        setNoPlatKereta('');
        setStatusSemakan('baharu');
      }
    } catch (err: any) {
      alert('Ralat semakan: ' + err.message);
    } finally {
      setSedangSemak(false);
    }
  };

  // 4. Proses Pendaftaran Giliran & Auto-Print 80mm Serta-Merta
  const prosesDaftarDanAutoAksi = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!nama.trim() || !noIC.trim() || !noTelefon.trim()) {
      alert('Sila pastikan Nama, No. Kad Pengenalan dan No. Telefon telah lengkap.');
      return;
    }

    setMemproses(true);
    try {
      let pesakitId: string;

      const { data: semakSediaAda } = await supabase
        .from('pesakit')
        .select('id')
        .eq('no_ic', noIC.trim())
        .maybeSingle();

      if (pesakitDitemui || semakSediaAda) {
        pesakitId = pesakitDitemui?.id || semakSediaAda!.id;
        const { error: errUpdate } = await supabase
          .from('pesakit')
          .update({
            nama: nama.trim(),
            no_telefon: noTelefon.trim(),
            alamat: alamat.trim() || null,
            perlu_kerusi_roda: perluWheelchair,
            catatan_mobiliti: perluWheelchair ? catatanMobiliti : null
          })
          .eq('id', pesakitId);

        if (errUpdate) throw errUpdate;
      } else {
        const { data: pesakitBaru, error: errPesakit } = await supabase
          .from('pesakit')
          .insert({
            nama: nama.trim(),
            no_ic: noIC.trim(),
            no_telefon: noTelefon.trim(),
            alamat: alamat.trim() || null,
            perlu_kerusi_roda: perluWheelchair,
            catatan_mobiliti: perluWheelchair ? catatanMobiliti : null
          })
          .select()
          .single();

        if (errPesakit) {
          if (errPesakit.code === '23505') {
            const { data: pesakitKonflik } = await supabase
              .from('pesakit')
              .select('id')
              .eq('no_ic', noIC.trim())
              .single();
            pesakitId = pesakitKonflik!.id;
          } else {
            throw errPesakit;
          }
        } else {
          pesakitId = pesakitBaru.id;
        }
      }

      // Jana Nombor Giliran Hari Ini mengikut Zon Masa Malaysia (GMT+8)
      const tarikhHariIniMY = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kuala_Lumpur',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());

      const { count } = await supabase
        .from('giliran')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', `${tarikhHariIniMY}T00:00:00+08:00`);

      const turutan = (count || 0) + 1;
      const noGiliranJana = `K-${String(turutan).padStart(3, '0')}`;

      // Semak Nombor Terkini Sebelum
      const { data: giliranAktif } = await supabase
        .from('giliran')
        .select('no_giliran, status')
        .in('status', ['dipanggil', 'sedang_rawat', 'rawatan'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      let noSebelum = giliranAktif?.no_giliran || null;
      if (!noSebelum && turutan > 1) {
        noSebelum = `K-${String(turutan - 1).padStart(3, '0')}`;
      }

      const targetPerawatId = (pilihTabibKhusus && perawatDipilih) ? perawatDipilih : null;
      const ustazObj = targetPerawatId ? senaraiPerawat.find(u => u.id === targetPerawatId) : null;

      const { error: errGiliran } = await supabase
        .from('giliran')
        .insert({
          no_giliran: noGiliranJana,
          pesakit_id: pesakitId,
          perawat_id: targetPerawatId,
          status: 'menunggu',
          jenis_pendaftaran: 'kiosk',
          perlu_kerusi_roda: perluWheelchair,
          no_plat_kereta: perluWheelchair ? noPlatKereta.trim().toUpperCase() : null,
          status_kerusi_roda: perluWheelchair ? 'menunggu_bantuan' : 'tiada'
        });

      if (errGiliran) throw errGiliran;

      const dataTiketBaharu = {
        no_giliran: noGiliranJana,
        nama: nama.trim(),
        no_telefon: noTelefon.trim(),
        perawat_id: targetPerawatId,
        perawat_nama: ustazObj ? ustazObj.nama : null,
        lokasi: ustazObj && ustazObj.no_bilik && ustazObj.no_bilik !== '-' ? ustazObj.no_bilik : 'Diumumkan di Skrin TV',
        masa: new Date().toLocaleTimeString('ms-MY', {
          timeZone: 'Asia/Kuala_Lumpur',
          hour: '2-digit',
          minute: '2-digit'
        }),
        tarikh: new Date().toLocaleDateString('ms-MY', {
          timeZone: 'Asia/Kuala_Lumpur',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        }),
        perlu_kerusi_roda: perluWheelchair,
        no_plat_kereta: noPlatKereta.trim().toUpperCase(),
        no_terkini_sebelum: noSebelum || 'Sedang Bermula'
      };

      setTiketSelesai(dataTiketBaharu);

    } catch (err: any) {
      alert('Ralat pendaftaran: ' + err.message);
    } finally {
      setMemproses(false);
    }
  };

  const renderPilihanTabib = () => (
    <div style={{
      backgroundColor: '#f8fbfb',
      border: '1.5px solid #cce3e1',
      borderRadius: '0.75rem',
      padding: '1.15rem',
      marginBottom: '1.25rem'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
        <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f766e', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
          <Stethoscope size={16} /> Agihan Perawat Rawatan
        </label>
        
        <button
          type="button"
          onClick={() => setPilihTabibKhusus(!pilihTabibKhusus)}
          style={{
            background: 'none',
            border: 'none',
            color: pilihTabibKhusus ? '#dc2626' : '#0284c7',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            textDecoration: 'underline'
          }}
        >
          {pilihTabibKhusus ? '← Tukar ke Automatik' : 'Pilih Perawat Tertentu?'}
        </button>
      </div>

      {!pilihTabibKhusus ? (
        <div style={{
          backgroundColor: '#f0f9ff',
          border: '1px dashed #0284c7',
          borderRadius: '0.6rem',
          padding: '0.85rem 1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <div style={{
            backgroundColor: 'rgba(2, 132, 199, 0.14)',
            color: '#0284c7',
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Sparkles size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>
              Automatik (Perawat Pertama Bersedia)
            </div>
            <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '0.15rem' }}>
              Sistem akan agihkan giliran anda ke bilik perawat yang pertama kosong untuk giliran lebih pantas.
            </div>
          </div>
        </div>
      ) : (
        <div>
          <p style={{ fontSize: '0.76rem', color: '#475569', margin: '0 0 0.5rem 0' }}>
            Sila pilih nama perawat yang anda ingin temui:
          </p>
          <select
            value={perawatDipilih}
            onChange={(e) => setPerawatDipilih(e.target.value)}
            style={{
              width: '100%',
              backgroundColor: '#ffffff',
              border: '1.5px solid #0284c7',
              borderRadius: '0.5rem',
              padding: '0.75rem 0.85rem',
              color: '#0f172a',
              fontSize: '0.9rem',
              fontWeight: 600,
              outline: 'none',
              boxSizing: 'border-box'
            }}
          >
            {senaraiPerawat.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nama} {u.no_bilik && u.no_bilik !== '-' ? `(${u.no_bilik})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* =====================================================================
          GAYA KHUSUS PENCETAK TERMA 80MM (PADAT, JIMAT KERTAS & TEPAT DI TENGAH)
         ===================================================================== */}
      <style dangerouslySetInnerHTML={{ __html: `
        #slip-thermal-80mm {
          display: none;
        }

        @media print {
          @page {
            size: 72mm 130mm;
            margin: 0mm;
          }
          html, body {
            width: 72mm !important;
            max-width: 72mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          #slip-thermal-80mm {
            display: block !important;
            width: 70mm !important;
            max-width: 70mm !important;
            margin: 0 auto !important;
            padding: 2mm 1mm 2mm 1mm !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-family: Arial, Helvetica, sans-serif !important;
            text-align: center !important;
            box-sizing: border-box !important;
          }
        }
      `}} />

      {/* =====================================================================
          SLIP CETAKAN TERMA 80MM (TERPAPAR HANYA SEMASA PRINT)
         ===================================================================== */}
      {tiketSelesai && (
        <div id="slip-thermal-80mm">
          <div style={{
            fontSize: '11pt',
            fontWeight: 900,
            lineHeight: 1.15,
            textTransform: 'uppercase',
            marginBottom: '1mm'
          }}>
            PUSAT RAWATAN ISLAM<br />DARUSSYIFA&apos;
          </div>

          <div style={{
            fontSize: '8.5pt',
            fontWeight: 700,
            letterSpacing: '0.04em',
            marginBottom: '1.5mm'
          }}>
            SLIP GILIRAN RASMI
          </div>

          <div style={{
            fontSize: '30pt',
            fontWeight: 900,
            lineHeight: 1,
            margin: '1mm 0 2.5mm 0',
            letterSpacing: '-0.5px'
          }}>
            {tiketSelesai.no_giliran}
          </div>

          {tiketSelesai.perlu_kerusi_roda && (
            <div style={{
              border: '1px dashed #000000',
              padding: '1.2mm 2mm',
              fontSize: '8pt',
              fontWeight: 800,
              marginBottom: '2mm',
              wordBreak: 'break-word'
            }}>
              KERUSI RODA: {tiketSelesai.no_plat_kereta || 'Drop-Off'}
            </div>
          )}

          <div style={{
            borderTop: '1px dashed #000000',
            borderBottom: '1px dashed #000000',
            padding: '1.8mm 0',
            marginBottom: '2mm',
            fontSize: '8.8pt',
            lineHeight: 1.3,
            textAlign: 'center'
          }}>
            <div style={{ marginBottom: '0.5mm', wordBreak: 'break-word' }}>
              Nama: <strong>{tiketSelesai.nama}</strong>
            </div>
            {tiketSelesai.perawat_nama && (
              <div style={{ marginBottom: '0.5mm', wordBreak: 'break-word' }}>
                Perawat: <strong>{tiketSelesai.perawat_nama}</strong>
              </div>
            )}
            <div style={{ marginBottom: '0.5mm' }}>
              Bilik: <strong>{tiketSelesai.lokasi}</strong>
            </div>
            <div style={{ marginBottom: '0.5mm' }}>
              Tarikh: <strong>{tiketSelesai.tarikh}</strong>
            </div>
            <div>
              Masa: <strong>{tiketSelesai.masa}</strong>
            </div>
          </div>

          <div style={{
            border: '1px solid #000000',
            padding: '1.5mm 2mm',
            marginBottom: '2mm',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '8pt', fontWeight: 700 }}>
              No. Terkini Sebelum Anda:
            </div>
            <div style={{ fontSize: '15pt', fontWeight: 900, margin: '0.5mm 0' }}>
              {tiketSelesai.no_terkini_sebelum}
            </div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, lineHeight: 1.2 }}>
              Sila nantikan panggilan di ruang menunggu.
            </div>
          </div>

          <div style={{ fontSize: '8pt', fontWeight: 700, lineHeight: 1.25, marginTop: '1.5mm' }}>
            Terima Kasih &amp;<br />Selamat Menjalani Rawatan
          </div>

          <div style={{ height: '6mm', paddingTop: '2mm', fontSize: '7.5pt' }}>
            --------------------------------
          </div>
        </div>
      )}

      {/* =====================================================================
          PAPARAN ANTARAMUKA KIOSK SKRIN (TEMA CERAH + CORAK GEOMETRIK ISLAMIK)
         ===================================================================== */}
      <div
        className="no-print"
        style={{
          minHeight: '100vh',
          backgroundColor: '#eef6f5',
          backgroundImage: `radial-gradient(circle at top, rgba(255, 255, 255, 0.72) 0%, rgba(238, 246, 245, 0.45) 55%, rgba(214, 236, 232, 0.65) 100%), ${CORAK_GEOMETRIK_ISLAMIK}`,
          backgroundRepeat: 'repeat',
          color: '#0f172a',
          padding: '2rem 1rem',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}
      >
        <div style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: 'rgba(255, 255, 255, 0.96)',
          border: '1.5px solid rgba(13, 148, 136, 0.22)',
          borderTop: '4px solid #0d9488',
          borderRadius: '1.25rem',
          padding: '2rem',
          boxShadow: '0 20px 45px -12px rgba(15, 76, 92, 0.16), 0 4px 12px rgba(15, 76, 92, 0.06)'
        }}>

          <div style={{ marginBottom: '1rem' }}>
            <Link href="/" style={{ color: '#0f766e', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none' }}>
              ← Kembali ke Menu Utama
            </Link>
          </div>

          {/* Logo SyifaLink */}
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <img 
              src="/logo.png" 
              alt="Logo SyifaLink" 
              style={{ 
                width: '160px', 
                height: 'auto', 
                margin: '0 auto 0.75rem auto', 
                display: 'block',
                filter: 'drop-shadow(0 4px 10px rgba(15, 76, 92, 0.15))'
              }} 
            />
            <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 600, color: '#475569' }}>
              Kiosk Pendaftaran Giliran &amp; Rawatan Darussyifa&apos;
            </p>
          </div>

          {/* BAHAGIAN 1: SEMAK NO. IC */}
          {statusSemakan === 'mula' && (
            <form onSubmit={tanganiSemakan}>
              <div style={{
                backgroundColor: '#f8fbfb',
                border: '1px solid #cce3e1',
                borderRadius: '0.85rem',
                padding: '1.35rem',
                marginBottom: '0.25rem'
              }}>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f766e', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Search size={18} /> Semakan Rekod Pesakit
                </h2>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.4rem' }}>
                    No. Kad Pengenalan: <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="cth: 850101015555"
                    value={carianIC}
                    onChange={(e) => setCarianIC(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#ffffff',
                      border: '1.5px solid #cbd5e1',
                      borderRadius: '0.5rem',
                      padding: '0.8rem 0.9rem',
                      color: '#0f172a',
                      fontSize: '1.05rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      letterSpacing: '0.04em'
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={sedangSemak}
                  style={{
                    width: '100%',
                    backgroundColor: '#0d9488',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.98rem',
                    border: 'none',
                    borderRadius: '0.5rem',
                    padding: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem',
                    boxShadow: '0 4px 12px rgba(13, 148, 136, 0.28)'
                  }}
                >
                  <Search size={18} /> {sedangSemak ? 'Menyemak Pangkalan Data...' : 'Semak Rekod'}
                </button>
              </div>
            </form>
          )}

          {/* BAHAGIAN 2A: REKOD DITEMUI */}
          {statusSemakan === 'ditemui' && pesakitDitemui && (
            <form onSubmit={prosesDaftarDanAutoAksi}>
              <div style={{
                backgroundColor: '#ecfdf5',
                border: '1.5px solid #10b981',
                borderRadius: '0.85rem',
                padding: '1.25rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#047857', fontWeight: 800, fontSize: '0.92rem' }}>
                    <UserCheck size={20} /> Rekod Pesakit Ditemui
                  </span>
                  <button
                    type="button"
                    onClick={semakSemula}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#475569',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    <RefreshCw size={13} /> Tukar No. IC
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.88rem' }}>
                  <div>
                    <span style={{ color: '#475569' }}>Nama Pesakit:</span>{' '}
                    <strong style={{ color: '#0f172a', fontSize: '1.05rem' }}>{nama}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#475569' }}>No. Kad Pengenalan:</span>{' '}
                    <span style={{ color: '#1e293b', fontWeight: 600 }}>{noIC}</span>
                  </div>
                  <div>
                    <span style={{ color: '#475569' }}>No. Telefon:</span>{' '}
                    <span style={{ color: '#1e293b', fontWeight: 600 }}>{noTelefon}</span>
                  </div>
                  {alamat && (
                    <div>
                      <span style={{ color: '#475569' }}>Alamat:</span>{' '}
                      <span style={{ color: '#334155' }}>{alamat}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bantuan Kerusi Roda */}
              <div style={{
                backgroundColor: perluWheelchair ? '#fffbeb' : '#f8fbfb',
                border: perluWheelchair ? '1.5px solid #f59e0b' : '1px solid #cce3e1',
                borderRadius: '0.75rem',
                padding: '1rem',
                marginBottom: '1.25rem'
              }}>
                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', fontWeight: 700, color: '#1e293b' }}>
                    <Accessibility size={20} color={perluWheelchair ? '#d97706' : '#0f766e'} />
                    Perlukan Bantuan Kerusi Roda (Wheelchair)?
                  </span>
                  <input
                    type="checkbox"
                    checked={perluWheelchair}
                    onChange={(e) => setPerluWheelchair(e.target.checked)}
                    style={{ width: '1.25rem', height: '1.25rem', accentColor: '#f59e0b', cursor: 'pointer' }}
                  />
                </label>

                {perluWheelchair && (
                  <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px dashed #fcd34d' }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#92400e', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.3rem' }}>
                      <Car size={14} color="#d97706" /> No. Plat Kenderaan:
                    </label>
                    <input
                      type="text"
                      required={perluWheelchair}
                      placeholder="cth: VAA 8821 (Alza Hitam)"
                      value={noPlatKereta}
                      onChange={(e) => setNoPlatKereta(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #f59e0b',
                        borderRadius: '0.4rem',
                        padding: '0.55rem 0.75rem',
                        color: '#92400e',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                )}
              </div>

              {renderPilihanTabib()}

              <button
                type="submit"
                disabled={memproses}
                style={{
                  width: '100%',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                  border: 'none',
                  borderRadius: '0.65rem',
                  padding: '1rem',
                  cursor: 'pointer',
                  letterSpacing: '0.02em',
                  boxShadow: '0 6px 16px rgba(5, 150, 105, 0.28)'
                }}
              >
                {memproses ? 'Memproses Pendaftaran...' : 'Daftar Giliran & Cetak Tiket'}
              </button>
            </form>
          )}

          {/* BAHAGIAN 2B: PESAKIT BAHARU */}
          {statusSemakan === 'baharu' && (
            <form onSubmit={prosesDaftarDanAutoAksi}>
              <div style={{
                backgroundColor: '#f8fbfb',
                border: '1px solid #cce3e1',
                borderRadius: '0.85rem',
                padding: '1.25rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#0f766e', fontWeight: 800, fontSize: '0.92rem' }}>
                    <UserPlus size={20} /> Pendaftaran Pesakit Baharu
                  </span>
                  <button
                    type="button"
                    onClick={semakSemula}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#475569',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    <RefreshCw size={13} /> Tukar No. IC
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>
                      No. Kad Pengenalan: <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={noIC}
                      onChange={(e) => setNoIC(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '0.4rem',
                        padding: '0.65rem 0.75rem',
                        color: '#0f172a',
                        fontSize: '0.9rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>
                      Nama Penuh: <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="cth: Ahmad bin Abdullah"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '0.4rem',
                        padding: '0.65rem 0.75rem',
                        color: '#0f172a',
                        fontSize: '0.9rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>
                      No. Telefon: <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="cth: 0191234567"
                      value={noTelefon}
                      onChange={(e) => setNoTelefon(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '0.4rem',
                        padding: '0.65rem 0.75rem',
                        color: '#0f172a',
                        fontSize: '0.9rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>
                      Alamat Kediaman (Pilihan):
                    </label>
                    <textarea
                      rows={2}
                      placeholder="cth: No. 12, Jalan Mawar, Seksyen 7, Shah Alam"
                      value={alamat}
                      onChange={(e) => setAlamat(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '0.4rem',
                        padding: '0.55rem 0.75rem',
                        color: '#0f172a',
                        fontSize: '0.85rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Bantuan Kerusi Roda */}
              <div style={{
                backgroundColor: perluWheelchair ? '#fffbeb' : '#f8fbfb',
                border: perluWheelchair ? '1.5px solid #f59e0b' : '1px solid #cce3e1',
                borderRadius: '0.75rem',
                padding: '1rem',
                marginBottom: '1.25rem'
              }}>
                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', fontWeight: 700, color: '#1e293b' }}>
                    <Accessibility size={20} color={perluWheelchair ? '#d97706' : '#0f766e'} />
                    Perlukan Bantuan Kerusi Roda (Wheelchair)?
                  </span>
                  <input
                    type="checkbox"
                    checked={perluWheelchair}
                    onChange={(e) => setPerluWheelchair(e.target.checked)}
                    style={{ width: '1.25rem', height: '1.25rem', accentColor: '#f59e0b', cursor: 'pointer' }}
                  />
                </label>

                {perluWheelchair && (
                  <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px dashed #fcd34d' }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#92400e', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.3rem' }}>
                      <Car size={14} color="#d97706" /> No. Plat Kenderaan:
                    </label>
                    <input
                      type="text"
                      required={perluWheelchair}
                      placeholder="cth: VAA 8821 (Alza Hitam)"
                      value={noPlatKereta}
                      onChange={(e) => setNoPlatKereta(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #f59e0b',
                        borderRadius: '0.4rem',
                        padding: '0.55rem 0.75rem',
                        color: '#92400e',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                )}
              </div>

              {renderPilihanTabib()}

              <button
                type="submit"
                disabled={memproses}
                style={{
                  width: '100%',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                  border: 'none',
                  borderRadius: '0.65rem',
                  padding: '1rem',
                  cursor: 'pointer',
                  letterSpacing: '0.02em',
                  boxShadow: '0 6px 16px rgba(5, 150, 105, 0.28)'
                }}
              >
                {memproses ? 'Memproses Pendaftaran...' : 'Daftar Giliran & Cetak Tiket'}
              </button>
            </form>
          )}
        </div>

        {/* MODAL PENGESAHAN DI SKRIN KIOSK */}
        {tiketSelesai && (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '1rem',
            zIndex: 100
          }}>
            <div style={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
              borderRadius: '0.75rem',
              width: '100%',
              maxWidth: '280px',
              padding: '1.25rem',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                color: '#059669',
                fontSize: '0.85rem',
                fontWeight: 800,
                marginBottom: '0.5rem'
              }}>
                <CheckCircle2 size={18} /> Pendaftaran Berjaya
              </div>

              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>
                NOMBOR GILIRAN ANDA
              </div>

              <div style={{
                fontSize: '3.25rem',
                fontWeight: 900,
                color: '#0f172a',
                lineHeight: 1.1,
                margin: '0.25rem 0 0.75rem 0'
              }}>
                {tiketSelesai.no_giliran}
              </div>

              <div style={{
                textAlign: 'center',
                fontSize: '0.85rem',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '0.5rem',
                padding: '0.65rem',
                marginBottom: '0.85rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem'
              }}>
                <div>Nama: <strong>{tiketSelesai.nama}</strong></div>
                {tiketSelesai.perawat_nama && <div>Perawat: <strong>{tiketSelesai.perawat_nama}</strong></div>}
                <div>Bilik: <strong>{tiketSelesai.lokasi}</strong></div>
                <div>No. Terkini: <strong>{tiketSelesai.no_terkini_sebelum}</strong></div>
              </div>

              <button
                type="button"
                onClick={cetakResitThermal80mm}
                style={{
                  width: '100%',
                  backgroundColor: '#0d9488',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.5rem',
                  padding: '0.65rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  marginBottom: '0.5rem'
                }}
              >
                <Printer size={16} /> Cetak Semula Tiket
              </button>

              <button
                type="button"
                onClick={semakSemula}
                style={{
                  width: '100%',
                  backgroundColor: '#f1f5f9',
                  color: '#334155',
                  border: '1px solid #cbd5e1',
                  borderRadius: '0.5rem',
                  padding: '0.55rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Selesai / Daftar Pesakit Seterusnya
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}