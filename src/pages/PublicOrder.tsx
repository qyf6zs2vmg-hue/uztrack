import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Order } from '../lib/types';
import { STATUS_LABELS } from '../lib/constants';
import { Package, MapPin, Clock, Phone, CheckCircle2, Truck } from 'lucide-react';
import { format, differenceInSeconds } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Logo, PoweredBy } from '../components/Branding';

export default function PublicOrder() {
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
        confirmed: true,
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

  const getCountdown = () => {
    if (!order?.expectedDeliveryAt) return '--:--:--';
    if (order.status !== 'IN_TRANSIT') return 'WAITING...';
    
    const diff = differenceInSeconds(order.expectedDeliveryAt.toDate(), currentTime);
    if (diff <= 0) return '00:00:00';
    const hours = Math.floor(diff / 3600);
    const mins = Math.floor((diff % 3600) / 60);
    const secs = diff % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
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

  if (order.confirmed) return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl geo-card !p-12 text-center shadow-2xl border-slate-100"
      >
        <div className="mx-auto w-20 h-20 bg-slate-900 rounded-2xl flex items-center justify-center text-white mb-8 shadow-xl shadow-slate-100">
          <CheckCircle2 size={40} />
        </div>
        
        <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-4 leading-tight">
          Sizning buyurtmangiz uchun rahmat!
        </h1>
        
        <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.2em] leading-relaxed px-4 mb-10">
          UzTrack • A Vantorix Product
        </p>

        <div className="space-y-4 pt-10 border-t-2 border-slate-50">
          <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl">
             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Buyurtma ID:</span>
             <span className="font-mono font-bold text-slate-900">#{order.id.toUpperCase()}</span>
          </div>

          <div className="flex justify-between items-center bg-emerald-50 p-4 rounded-xl border border-emerald-100">
             <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Holati:</span>
             <span className="font-black text-emerald-600">YETKAZIB BERILDI</span>
          </div>

          {order.deliveredAt && (
             <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Yetkazilgan vaqt:</span>
                <span className="font-bold text-slate-900">{format(order.deliveredAt.toDate(), 'dd.MM.yyyy HH:mm')}</span>
             </div>
          )}

          <div className="grid grid-cols-1 gap-4 text-left pt-2">
             {order.driverPhone && (
               <div className="bg-slate-50 p-4 rounded-xl flex items-center gap-4 border border-slate-100">
                 <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-slate-400 shadow-sm">
                   <Phone size={18} />
                 </div>
                 <div>
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Haydovchi mobil aloqasi</p>
                   <p className="font-bold text-slate-900">{order.driverPhone}</p>
                 </div>
               </div>
             )}
             
             {order.driverPhoto && (
               <div className="bg-slate-50 p-4 rounded-xl overflow-hidden border border-slate-100">
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Topshirish fotosurati:</p>
                 <img 
                    src={order.driverPhoto} 
                    alt="Delivery" 
                    className="w-full h-40 object-cover rounded-lg border border-slate-200 shadow-inner" 
                    referrerPolicy="no-referrer" 
                 />
               </div>
             )}
          </div>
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

      <main className="max-w-4xl mx-auto p-6 pt-10 sm:pt-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-slate-500 font-bold text-sm uppercase tracking-[0.2em] mb-2">Tizimdagi buyurtma</p>
            <h1 className="text-4xl font-extrabold tracking-tighter text-slate-900">Buyurtma #{order.id.slice(0, 8).toUpperCase()}</h1>
          </div>
          <div className="flex gap-4">
             <div className="geo-badge !bg-blue-100 !text-blue-600 !py-2 !px-4">Hudud: {order.destinationRegion}</div>
          </div>
        </div>

        <div className="geo-card !p-0 overflow-hidden">
          <div className="p-10 border-b-2 border-slate-100">
            <div className="geo-badge !lowercase !capitalize mb-6">Holati: {STATUS_LABELS[order.status]}</div>
            <h2 className="text-4xl font-black text-slate-900 leading-tight mb-4">{order.clientName}</h2>
            <p className="text-slate-500 font-medium max-w-2xl leading-relaxed">
              Sizning yukingiz: <span className="text-slate-900 italic">"{order.description}"</span>
            </p>

            <div className="grid md:grid-cols-3 gap-10 mt-12 pt-10 border-t border-slate-100">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Taxminiy yetib kelish</label>
                <div className="text-4xl font-black text-blue-600 font-mono tracking-tighter tabular-nums">{getCountdown()}</div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Yo'nalish</label>
                <p className="text-lg font-bold text-slate-800">Toshkentdan {order.destinationRegion}ga</p>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Hisoblash asosi</label>
                <p className="text-lg font-bold text-slate-800">O'rtacha 70 km/soat</p>
              </div>
            </div>
          </div>

          <div className="p-10 bg-slate-50 flex flex-col sm:flex-row items-center gap-8">
            {order.driverPhoto ? (
              <img src={order.driverPhoto} alt="Kuryer" className="w-20 h-20 rounded-full border-4 border-white shadow-xl object-cover shrink-0" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-slate-200 flex items-center justify-center shrink-0 border-4 border-white shadow-lg">
                <Truck size={32} className="text-slate-400" />
              </div>
            )}
            <div className="flex-1 text-center sm:text-left">
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Mas'ul xodimlari</p>
               <p className="text-xl font-extrabold text-slate-900 leading-none mb-2">{order.driverPhone ? 'Haydovchi bilan bog\'lanish' : 'Kuryer tayinlanmoqda'}</p>
               {order.driverPhone && (
                 <a href={`tel:${order.driverPhone}`} className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-1.5 rounded-full font-bold text-sm hover:bg-blue-200 transition-colors">
                   <Phone size={14} /> {order.driverPhone}
                 </a>
               )}
            </div>
            <div className="w-full sm:w-auto">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 sm:text-right">Bog'lanish</p>
              <div className="flex items-center gap-2 font-bold text-emerald-500 text-xs sm:justify-end">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                Jonli sinxronizatsiya faol
              </div>
            </div>
          </div>

          <div className="p-10">
            <button
              onClick={handleConfirm}
              disabled={confirming}
              className="w-full rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 p-8 text-white text-xl font-black uppercase tracking-tighter shadow-xl shadow-emerald-200 hover:bg-emerald-600 transition-all disabled:opacity-50 disabled:grayscale"
            >
                {confirming ? 'Tasdiqlanmoqda...' : 'Yukni qabul qilganingizni tasdiqlang'}
            </button>
          </div>
        </div>

        <div className="p-8 bg-blue-50/50 border-2 border-dashed border-blue-200 rounded-xl text-blue-600 font-medium text-xs leading-relaxed italic text-center">
          <strong>Xavfsizlik protokoli:</strong> Ushbu bayonnomaga kirish Firestore xavfsizlik darajasidagi noyob identifikator mantig'i orqali ruxsat etiladi. Ushbu kuzatuv raqami uchun umumiy autentifikatsiya talab etilmaydi.
        </div>
      </main>
    </div>
  );
}
