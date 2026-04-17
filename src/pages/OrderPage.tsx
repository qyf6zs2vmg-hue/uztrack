import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Order } from '../lib/types';
import { STATUS_LABELS, STATUS_COLORS } from '../lib/constants';
import { Package, MapPin, Clock, Phone, CheckCircle2, Truck } from 'lucide-react';
import { format, differenceInSeconds, addHours } from 'date-fns';
import { uz } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Logo, PoweredBy } from '../components/Branding';

export default function OrderPage() {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!id) return;
    const unsubscribe = onSnapshot(doc(db, 'orders', id), (docSnap) => {
      if (docSnap.exists()) {
        setOrder({ id: docSnap.id, ...docSnap.data() } as Order);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [id]);

  const handleConfirm = async () => {
    if (!id || !order) return;
    setConfirming(true);
    try {
      await updateDoc(doc(db, 'orders', id), {
        clientConfirmed: true,
        status: 'DELIVERED',
        deliveredAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
    } finally {
      setConfirming(false);
    }
  };

  const getDeliveryInfo = () => {
    if (!order) return { label: 'Yuk kutilmoqda', value: '--:--:--' };
    
    if (order.status === 'DELIVERED') {
      return { label: 'Metrika', value: 'YETKAZILDI' };
    }

    if (order.status === 'IN_TRANSIT') {
      if (!order.deliveryStartTime) return { label: 'Tayyorlanmoqda', value: '00:00:00' };
      
      const start = order.deliveryStartTime.toDate();
      const durationSeconds = (order.deliveryDuration || 5) * 3600;
      const elapsedSeconds = differenceInSeconds(currentTime, start);
      const remainingSeconds = durationSeconds - elapsedSeconds;
      
      if (remainingSeconds <= 0) return { label: 'Manzilga yetdi', value: '00:00:00' };
      
      const h = Math.floor(remainingSeconds / 3600);
      const m = Math.floor((remainingSeconds % 3600) / 60);
      const s = remainingSeconds % 60;
      return { label: 'Qolgan vaqt (Timer)', value: `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}` };
    }

    // Before IN_TRANSIT
    const baseTime = new Date();
    baseTime.setHours(20, 0, 0, 0); // 20:00 today
    const arrival = addHours(baseTime, order.deliveryDuration || 5);
    return { 
      label: 'Taxminiy yetib kelish vaqti', 
      value: format(arrival, "do MMMM, HH:mm", { locale: uz }) 
    };
  };

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">UzTrack • Vantorix</p>
      </div>
    </div>
  );

  if (!order) return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-slate-100">
      <Package size={64} className="text-slate-300 mb-4" />
      <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Ruxsat berilmadi yoki buyurtma o'chirilgan</h1>
      <p className="text-slate-500 mt-2">Kuzatuv raqami noto'g'ri yoki tizimdan o'chirilgan.</p>
    </div>
  );

  const deliveryInfo = getDeliveryInfo();
  const statusColor = STATUS_COLORS[order.status] || { bg: 'bg-slate-100', text: 'text-slate-600', ring: 'ring-slate-200' };

  if (order.clientConfirmed) return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl geo-card !p-12 text-center shadow-2xl border-slate-100"
      >
        <div className="mx-auto w-20 h-20 bg-slate-900 rounded-2xl flex items-center justify-center text-white mb-8 shadow-xl shadow-slate-100">
          <CheckCircle2 size={40} />
        </div>
        
        <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2 leading-tight">
          Sizning buyurtmangiz uchun rahmat!
        </h1>
        
        <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.2em] leading-relaxed px-4 mb-4 text-center">
          UzTrack kompaniyasi sizga minnatdorchilik bildiradi
        </p>

        <div className="space-y-4 pt-10 border-t-2 border-slate-50">
          <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl">
             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Buyurtma ID:</span>
             <span className="font-mono font-bold text-slate-900">#{order.id.toUpperCase()}</span>
          </div>

          <div className="flex justify-between items-center bg-emerald-50 p-4 rounded-xl border border-emerald-100">
             <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Holati:</span>
             <span className="font-black text-emerald-600 uppercase">Yetkazib berildi</span>
          </div>

          {order.deliveredAt && (
             <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Qabul qilingan vaqt:</span>
                <span className="font-bold text-slate-900">{format(order.deliveredAt.toDate(), 'dd.MM.yyyy HH:mm')}</span>
             </div>
          )}
        </div>
      </motion.div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 overflow-x-hidden">
      {/* Enterprise Header */}
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center whitespace-nowrap overflow-hidden">
        <div className="flex flex-col shrink-0">
          <div className="flex items-center gap-2 font-black text-2xl tracking-tight text-slate-900 leading-none">
            UZTRACK
          </div>
          <PoweredBy />
        </div>
        <div className="hidden lg:block bg-slate-50 border border-slate-100 rounded-md px-4 py-1.5 font-mono text-[10px] text-slate-400 w-[300px] truncate uppercase tracking-widest text-center">
          Order Node: {order.id.slice(0, 12).toUpperCase()}
        </div>
        <div className="text-right shrink-0">
          <p className="text-[10px] font-extrabold text-slate-300 uppercase tracking-widest mb-1 leading-none">Portal Access</p>
          <p className="text-[10px] font-black leading-none text-slate-900 uppercase">CLIENT VIEW</p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-10 space-y-6 sm:space-y-10">
        {/* HERO SECTION: STATUS & TIME */}
        <section className={cn("rounded-3xl p-8 sm:p-12 text-center shadow-2xl border-b-[8px] transition-all", statusColor.bg, statusColor.text.replace('text-', 'border-'))}>
           <div className="space-y-2 mb-10">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60">Buyurtma joriy holati</p>
              <h1 className="text-4xl sm:text-6xl font-black tracking-tighter uppercase">
                {STATUS_LABELS[order.status]}
              </h1>
           </div>

           <div className="bg-white/40 backdrop-blur-md rounded-2xl p-8 sm:p-10 border border-white/60 inline-block min-w-full sm:min-w-[400px]">
              <p className="text-[11px] font-black uppercase tracking-[0.3em] mb-4 opacity-70">{deliveryInfo.label}</p>
              <div className="text-5xl sm:text-7xl font-black tracking-tighter tabular-nums font-mono">
                {deliveryInfo.value}
              </div>
           </div>

           {order.driverPhone && (
             <div className="mt-10 flex flex-col items-center gap-4">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-lg">
                   <Phone size={20} className={statusColor.text} />
                 </div>
                 <a href={`tel:${order.driverPhone}`} className="text-2xl sm:text-3xl font-black tracking-tight border-b-4 border-current hover:opacity-70 transition-opacity">
                   {order.driverPhone}
                 </a>
               </div>
               <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Haydovchi mobil aloqasi</p>
             </div>
           )}
        </section>

        {/* DETAILS SECTION */}
        <div className="grid gap-6 lg:grid-cols-2">
           <div className="geo-card flex flex-col justify-center gap-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Qabul qiluvchi</p>
              <h2 className="text-2xl font-black text-slate-900">{order.clientName}</h2>
              <div className="flex items-center gap-2 font-bold text-slate-500">
                <MapPin size={16} />
                <span>Toshkent → {order.destinationRegion}</span>
              </div>
           </div>

           <div className="geo-card flex flex-col justify-center gap-2 bg-slate-900 border-black !text-white">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Yuk tafsilotlari</p>
              <p className="text-lg font-bold italic opacity-90 leading-tight">"{order.description}"</p>
              <div className="mt-2 text-[10px] font-black opacity-50 uppercase tracking-widest">
                ID: {order.id.slice(0, 16).toUpperCase()}
              </div>
           </div>
        </div>

        {/* CONFIRMATION BLOCK (Visible before confirmation) */}
        {!order.clientConfirmed && (
          <div className="pt-4">
            <button
              onClick={handleConfirm}
              disabled={confirming}
              className="group relative w-full rounded-2xl bg-slate-900 p-8 text-white transition-all hover:bg-black active:translate-y-1 overflow-hidden"
            >
              <div className="relative z-10 flex flex-col items-center gap-2">
                <span className="text-2xl font-black uppercase tracking-tighter">
                  {confirming ? 'Tasdiqlanmoqda...' : 'Yukni qabul qilib oldim'}
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest group-hover:text-emerald-400 transition-colors">
                  Buyurtmani yakunlash uchun bosing
                </span>
              </div>
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </div>
        )}

        <div className="p-8 bg-blue-50/50 border-2 border-dashed border-blue-200 rounded-xl text-blue-600 font-medium text-[10px] leading-relaxed italic text-center uppercase tracking-widest">
          <strong>Xavfsizlik:</strong> Ushbu portal faqat kuzatuv uchun. Tizim avtomatik ravishda jonli vaqtni yangilab turadi.
        </div>
      </main>
    </div>
  );
}
