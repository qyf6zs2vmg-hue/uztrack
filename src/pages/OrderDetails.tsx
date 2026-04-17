import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, onSnapshot, updateDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { Order, OrderStatus } from '../lib/types';
import { ORDER_STATUSES, STATUS_LABELS, STATUS_COLORS } from '../lib/constants';
import { useAuth } from '../App';
import { ArrowLeft, Copy, ExternalLink, Camera, Phone, MapPin, Clock, CheckCircle2, LayoutGrid, Trash2, AlertTriangle } from 'lucide-react';
import { format, differenceInSeconds, isAfter, addHours } from 'date-fns';
import { uz } from 'date-fns/locale';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function OrderDetails() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [driverPhone, setDriverPhone] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!id) return;
    const unsubscribe = onSnapshot(doc(db, 'orders', id), (docSnap) => {
      if (docSnap.exists()) {
        const data = { id: docSnap.id, ...docSnap.data() } as Order;
        setOrder(data);
        if (data.driverPhone) setDriverPhone(data.driverPhone);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [id]);

  const updateStatus = async (newStatus: OrderStatus) => {
    if (!id || !order || !profile) return;
    
    // Role-based validation
    const warehouseStatuses: OrderStatus[] = ['SENT_TO_WAREHOUSE', 'PREPARING', 'READY', 'WAITING_DRIVER'];
    const driverStatuses: OrderStatus[] = ['TAKEN', 'IN_TRANSIT'];

    if (profile.role === 'warehouse' && !warehouseStatuses.includes(newStatus)) {
      alert('Omborchi faqat ombor holatlarini oʻzgartira oladi');
      return;
    }
    if (profile.role === 'driver' && !driverStatuses.includes(newStatus)) {
      alert('Haydovchi faqat yetkazib berish holatlarini oʻzgartira oladi');
      return;
    }

    const updateData: any = {
      status: newStatus,
      updatedAt: serverTimestamp(),
    };

    if (newStatus === 'IN_TRANSIT' && !order.deliveryStartTime) {
      updateData.deliveryStartTime = serverTimestamp();
    }

    if (newStatus === 'DELIVERED') {
      updateData.deliveredAt = serverTimestamp();
    }

    try {
      await updateDoc(doc(db, 'orders', id), updateData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!id || !order || !profile) return;
    if (profile.role !== 'manager') {
      alert('Faqat menejer buyurtmani oʻchira oladi');
      return;
    }
    if (order.status !== 'DELIVERED' || !order.clientConfirmed) {
      alert('Buyurtma yetkazib berilmagan yoki mijoz tomonidan tasdiqlanmagan. Oʻchirish mumkin emas.');
      return;
    }

    if (!confirm('Ushbu buyurtmani tizimdan butunlay oʻchirmoqchimisiz?')) return;

    setDeleting(true);
    try {
      await deleteDoc(doc(db, 'orders', id));
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      alert('Oʻchirishda xatolik yuz berdi');
    } finally {
      setDeleting(false);
    }
  };

  const handleDriverDetails = async () => {
    if (!id || !profile) return;
    if (profile.role === 'warehouse') {
      alert('Omborchi haydovchi maʻlumotlarini oʻzgartira olmaydi');
      return;
    }
    
    try {
      await updateDoc(doc(db, 'orders', id), {
        driverPhone,
        updatedAt: serverTimestamp(),
      });
      alert('Saqlandi');
    } catch (err) {
      console.error(err);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0] || !id || !profile) return;
    if (profile.role === 'warehouse') {
      alert('Omborchi rasm yuklay olmaydi');
      return;
    }
    
    setUploading(true);
    const file = e.target.files[0];
    const storageRef = ref(storage, `orders/${id}/driver_photo_${Date.now()}`);

    try {
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      await updateDoc(doc(db, 'orders', id), {
        driverPhoto: url,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const copyPublicLink = () => {
    const url = `${window.location.origin}/order/${id}`;
    navigator.clipboard.writeText(url);
    alert('Nusxalandi');
  };

  const getDeliveryInfo = () => {
    if (!order) return { label: 'WAITING...', value: '--:--:--' };
    
    if (order.status === 'DELIVERED') {
      return { label: 'STATUS', value: 'YAKUNLANDI' };
    }

    if (order.status === 'IN_TRANSIT') {
      if (!order.deliveryStartTime) return { label: 'TIMER', value: '00:00:00' };
      
      const start = order.deliveryStartTime.toDate();
      const durationSeconds = (order.deliveryDuration || 5) * 3600;
      const elapsedSeconds = differenceInSeconds(currentTime, start);
      const remainingSeconds = durationSeconds - elapsedSeconds;
      
      if (remainingSeconds <= 0) return { label: 'STATUS', value: 'MANZILGA YETDI' };
      
      const h = Math.floor(remainingSeconds / 3600);
      const m = Math.floor((remainingSeconds % 3600) / 60);
      const s = remainingSeconds % 60;
      return { label: 'QOLGAN VAQT', value: `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}` };
    }

    // Before IN_TRANSIT: Fixed departure 20:00 + duration
    const baseTime = new Date();
    baseTime.setHours(20, 0, 0, 0);
    const arrival = addHours(baseTime, order.deliveryDuration || 5);
    return { 
      label: 'TAXMINIY YETIB KELISH', 
      value: format(arrival, "do MMMM, HH:mm", { locale: uz }) 
    };
  };

  const getDeliveryStatus = () => {
    if (!order?.deliveredAt || !order?.expectedDeliveryAt) return null;
    const isLate = isAfter(order.deliveredAt.toDate(), order.expectedDeliveryAt.toDate());
    return isLate 
      ? { text: 'DELAYED', color: 'bg-red-500 text-white border-red-700' } 
      : { text: 'ON TIME', color: 'bg-emerald-500 text-white border-emerald-700' };
  };

  if (loading) return <div className="py-20 flex justify-center"><div className="w-10 h-10 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!order) return <div className="geo-card text-center py-10 font-bold uppercase tracking-widest text-slate-400">Ma'lumot topilmadi</div>;

  const info = getDeliveryInfo();
  const colors = STATUS_COLORS[order.status] || { bg: 'bg-slate-100', text: 'text-slate-600', ring: 'ring-slate-200' };
  const deliveryStatus = getDeliveryStatus();

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 pb-6 border-b-2 border-slate-100">
        <div>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 hover:text-slate-900 transition-colors mb-4"
          >
            <ArrowLeft size={14} /> Tizim asosi
          </button>
          <div className="flex flex-wrap items-center gap-6">
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter">
              #{order.id.slice(0, 8).toUpperCase()} 
            </h2>
            <div className={cn("px-6 py-2 rounded-xl text-lg font-black uppercase tracking-tighter shadow-sm border-b-4", colors.bg, colors.text, colors.ring.replace('ring-', 'border-'))}>
              {STATUS_LABELS[order.status]}
            </div>
            {deliveryStatus && (
              <div className={cn("px-4 py-2 rounded-xl text-sm font-black uppercase tracking-[0.2em] border-b-4", deliveryStatus.color)}>
                 {deliveryStatus.text}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          <button onClick={copyPublicLink} className="geo-card !p-3 !px-5 flex items-center gap-2 hover:bg-slate-50 transition-colors text-[10px] font-black uppercase tracking-widest text-slate-600">
            <Copy size={16} /> NUSXALASH
          </button>
          <a href={`/order/${order.id}`} target="_blank" className="geo-card !p-3 !px-5 !bg-slate-900 border-black !text-white flex items-center gap-2 hover:bg-black transition-colors text-[10px] font-black uppercase tracking-widest">
            <ExternalLink size={16} /> TRACKING LINK
          </a>
          {profile?.role === 'manager' && order.clientConfirmed && (
            <button 
              onClick={handleDelete} 
              disabled={deleting}
              className={cn(
                "geo-card !p-3 !px-5 flex items-center gap-2 transition-all text-[10px] font-black uppercase tracking-widest bg-red-50 text-red-600 border-red-200 hover:bg-red-600 hover:text-white" 
              )}
            >
              <Trash2 size={16} /> {deleting ? 'OCHIRILMOQDA...' : 'OCHIRISH'}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <div className="geo-card !p-0 overflow-hidden border-2 border-slate-100 shadow-xl shadow-slate-100">
            <div className="p-10 border-b-2 border-slate-50 flex flex-col md:flex-row justify-between items-start gap-8">
              <div className="flex-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Buyurtma egasi (Client)</p>
                <h3 className="text-4xl font-black text-slate-900 tracking-tight">{order.clientName}</h3>
                <div className="mt-4 flex items-center gap-4 text-slate-500 font-bold">
                   <Phone size={16} />
                   <span>{order.phone || 'Telefon kiritilmagan'}</span>
                </div>
              </div>
              <div className="bg-slate-50 p-6 rounded-2xl border-2 border-slate-100 min-w-[240px]">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2 text-center">{info.label}</p>
                <p className="text-4xl font-black text-blue-600 font-mono tracking-tighter tabular-nums text-center">{info.value}</p>
              </div>
            </div>

            <div className="p-10 grid md:grid-cols-2 gap-10">
              <div className="space-y-8">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 border-2 border-slate-100 shadow-sm">
                    <MapPin size={24} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Manzil (Destinated Region)</label>
                    <p className="text-xl font-black text-slate-800">{order.destinationRegion}</p>
                  </div>
                </div>
                
                <div className="bg-slate-50 p-6 rounded-2xl border-2 border-slate-100 relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-4 opacity-5">
                      <Clock size={80} />
                   </div>
                   <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-4">Vaqt ko'rsatkichlari (Timeline)</label>
                   <div className="space-y-4">
                      <div className="flex justify-between items-end border-b border-slate-200 pb-2">
                         <span className="text-[10px] font-bold text-slate-900">YARATILGAN:</span>
                         <span className="font-mono text-xs font-bold">{format(order.createdAt?.toDate() || new Date(), 'dd.MM.yyyy HH:mm')}</span>
                      </div>
                      <div className="flex justify-between items-end">
                         <span className="text-[10px] font-bold text-emerald-600">YETKAZILGAN (ACTUAL):</span>
                         <span className="font-mono text-xs font-bold text-emerald-700">{order.deliveredAt ? format(order.deliveredAt.toDate(), 'dd.MM.yyyy HH:mm') : 'WAITING...'}</span>
                      </div>
                   </div>
                </div>
              </div>
              <div className="space-y-8">
                <div className="flex flex-col p-6 bg-slate-50 rounded-2xl border-2 border-slate-100 h-full">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-4">Yuk tafsilotlari (Cargo Info)</label>
                  <p className="text-base font-bold text-slate-700 leading-relaxed italic">"{order.description}"</p>
                  
                  {order.clientConfirmed && (
                    <div className="mt-auto pt-6 flex items-center gap-3 text-emerald-600 font-black text-[10px] uppercase tracking-widest">
                       <CheckCircle2 size={16} /> Mijoz tomonidan tasdiqlandi
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="geo-card border-2 border-slate-100">
            <div className="flex items-center gap-2 mb-8 text-slate-900 border-b-2 border-slate-50 pb-4">
              <LayoutGrid size={20} />
              <h3 className="font-black uppercase tracking-widest text-xs">Operatsion boshqaruv (Status Control)</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {ORDER_STATUSES.map((status) => {
                const warehouseStatuses = ['SENT_TO_WAREHOUSE', 'PREPARING', 'READY', 'WAITING_DRIVER'];
                const driverStatuses = ['TAKEN', 'IN_TRANSIT'];
                const isManager = profile?.role === 'manager';
                const isWarehouse = profile?.role === 'warehouse';
                const isDriver = profile?.role === 'driver';

                const isAllowed = isManager || 
                                (isWarehouse && warehouseStatuses.includes(status)) ||
                                (isDriver && driverStatuses.includes(status));

                const colorConfig = STATUS_COLORS[status];

                return (
                  <button
                    key={status}
                    onClick={() => updateStatus(status)}
                    disabled={!isAllowed || status === 'DELIVERED'}
                    className={cn(
                      "group relative px-4 py-8 rounded-2xl font-black text-[10px] uppercase tracking-tighter transition-all border-2 flex flex-col items-center justify-center gap-3",
                      order.status === status
                        ? "bg-slate-900 border-black text-white shadow-xl translate-y-[-2px]"
                        : isAllowed 
                          ? "bg-white border-slate-100 text-slate-400 hover:border-blue-400 hover:text-slate-900"
                          : "bg-slate-50 border-slate-50 text-slate-200 cursor-not-allowed opacity-50"
                    )}
                  >
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      order.status === status ? "bg-blue-400 animate-pulse" : colorConfig.bg.replace('-100', '-500')
                    )}></div>
                    {STATUS_LABELS[status]}
                    {status === 'DELIVERED' && (
                       <span className="absolute -top-2 -right-2 bg-amber-400 text-white p-1 rounded-full"><Clock size={10} /></span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-8 p-4 bg-amber-50 border-2 border-amber-100 rounded-xl flex gap-4">
               <AlertTriangle className="text-amber-500 shrink-0" size={20} />
               <p className="text-[10px] font-bold text-amber-900/60 leading-relaxed uppercase tracking-widest">
                  ESLATMA: "YETKAZIB BERILDI" (DELIVERED) statusi faqat mijoz tomonidan kuzatuv havolasi orqali yukni qabul qilib olgandan keyin avtomatik tarzda o'rnatiladi. Xodimlar ushbu statusni qo'lda o'zgartirolmaydi.
               </p>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="geo-card !p-8 space-y-8 border-2 border-slate-100">
            <h3 className="font-black uppercase tracking-widest text-xs text-slate-900 border-b-2 border-slate-100 pb-4">Xodim va Logistika</h3>
            
            {profile?.role !== 'warehouse' && (
              <>
                <div className="space-y-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block px-1">Haydovchi bilan bog'lanish</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="+998..."
                      value={driverPhone}
                      onChange={(e) => setDriverPhone(e.target.value)}
                      className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-5 py-3 text-sm font-bold focus:border-blue-500 focus:bg-white outline-none transition-all shadow-inner"
                    />
                    <button onClick={handleDriverDetails} className="bg-slate-900 text-white px-5 rounded-xl font-black text-[10px] uppercase hover:bg-black transition-all border-b-4 border-black active:translate-y-1 active:border-b-0">SOZLASH</button>
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block px-1">Yetkazish fotosurati</label>
                  <div className="relative group rounded-3xl overflow-hidden border-2 border-slate-100 bg-slate-50 min-h-[240px] flex items-center justify-center text-center shadow-inner">
                    {order.driverPhoto ? (
                      <a href={order.driverPhoto} target="_blank">
                        <img src={order.driverPhoto} alt="Cargo" referrerPolicy="no-referrer" className="w-full h-64 object-cover transition-transform group-hover:scale-105 duration-700" />
                      </a>
                    ) : (
                      <div className="p-8">
                        <Camera size={48} className="mx-auto mb-4 text-slate-200" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">Rasm biriktirilmagan</p>
                      </div>
                    )}
                  </div>
                  
                  <label className={cn(
                    "flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-blue-600 px-6 py-4 text-[10px] font-black text-white uppercase tracking-[0.2em] transition-all hover:bg-blue-700 shadow-xl shadow-blue-100 border-b-4 border-blue-800 active:translate-y-1 active:border-b-0",
                    uploading && "opacity-50 pointer-events-none"
                  )}>
                    <Camera size={18} />
                    {uploading ? 'YUKLANMOQDA...' : 'SURAT YUKLASH'}
                    <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                  </label>
                </div>
              </>
            )}

            {profile?.role === 'warehouse' && (
              <div className="p-8 bg-slate-50 rounded-3xl border-2 border-slate-100/50 text-center flex flex-col items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                   <AlertTriangle size={24} className="text-slate-300" />
                </div>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
                   OMBORCHI HAYDOVCHI MA'LUMOTLARINI BAXSH ETOLMAYDI. USHBU FUNKSIYA FAQAT MENEJER VA HAYDOVCHI UCHUN SAQLANGAN.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
