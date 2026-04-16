import React, { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useNavigate } from 'react-router-dom';
import { REGIONS } from '../lib/constants';
import { calculateETA } from '../lib/utils';
import { ArrowLeft, Send } from 'lucide-react';
import { addHours } from 'date-fns';
import { motion } from 'motion/react';

import { useAuth } from '../App';

export default function CreateOrder() {
  const { profile, loading: authLoading } = useAuth();
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [region, setRegion] = useState(REGIONS[0].name);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && profile && profile.role !== 'manager') {
      navigate('/dashboard');
    }
  }, [profile, authLoading, navigate]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    
    setLoading(true);

    try {
      console.log('Buyurtma yaratish boshlandi...');
      const selectedRegion = REGIONS.find(r => r.name === region)!;
      const etaHours = calculateETA(selectedRegion.distance);
      const now = new Date();
      const etaArrival = addHours(now, etaHours);

      const orderData = {
        clientName,
        description,
        destinationRegion: region,
        phone,
        status: 'SENT_TO_WAREHOUSE',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        etaHours,
        expectedDeliveryAt: Timestamp.fromDate(etaArrival),
        confirmed: false
      };

      const docRef = await addDoc(collection(db, 'orders'), orderData);
      console.log('Buyurtma muvaffaqiyatli yaratildi:', docRef.id);
      
      // Redirect using the new ID
      navigate(`/dashboard/order/${docRef.id}`);
    } catch (err) {
      console.error('Buyurtma yaratishda xatolik:', err);
      alert('Buyurtma yaratishda xatolik yuz berdi: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-700">
      <button
        onClick={() => navigate('/dashboard')}
        className="mb-8 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 transition-colors hover:text-slate-900"
      >
        <ArrowLeft size={14} />
        Asosiy oynaga qaytish
      </button>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="geo-card"
      >
        <div className="mb-10 text-center sm:text-left">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Yangi buyurtmani ro'yxatdan o'tkazish</h2>
          <p className="text-slate-500 mt-2">Kuzatuv raqamini yaratish uchun yuk tafsilotlarini kiriting</p>
        </div>
        
        <form onSubmit={handleCreate} className="space-y-8">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Qabul qiluvchi</label>
              <input
                type="text"
                required
                placeholder="Mijozning to'liq ismi"
                className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-5 py-3 text-sm font-bold placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Aloqa uchun ma'lumot</label>
              <input
                type="tel"
                placeholder="+998 XX XXX XXXX"
                className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-5 py-3 text-sm font-bold placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Hudud</label>
            <select
              className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-5 py-3 text-sm font-bold focus:border-blue-500 focus:bg-white focus:outline-none transition-all appearance-none"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            >
              {REGIONS.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name.toUpperCase()} — {r.distance}KM
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Buyurtma tafsilotlari</label>
            <textarea
              required
              rows={4}
              placeholder="Yuk tarkibi, vazni, maxsus ko'rsatmalar..."
              className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-5 py-3 text-sm font-bold placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none transition-all resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="rounded-xl bg-blue-50/50 p-5 flex items-start gap-4 border-2 border-blue-100/50">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
              <Send size={16} />
            </div>
            <div>
              <p className="text-xs font-bold text-blue-900 mb-1 uppercase tracking-wider">Avtomatlashtirilgan logistika hisobi</p>
              <p className="text-xs text-blue-700 leading-relaxed font-medium">Tizim o'rtacha 70 km/soat tezlik asosida taxminiy yetkazib berish vaqtini hisoblaydi. Kuzatuv havolasi doimiy va ochiq bo'ladi.</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-slate-900 border-b-4 border-black px-6 py-4 text-white transition-all hover:bg-black active:border-b-0 active:translate-y-1 disabled:bg-slate-300 disabled:border-slate-400 font-extrabold uppercase tracking-widest text-sm"
          >
            {loading ? "Jarayon ketmoqda..." : "Buyurtma yaratish"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
