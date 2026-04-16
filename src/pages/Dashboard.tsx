import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Order } from '../lib/types';
import { useAuth } from '../App';
import { useNavigate } from 'react-router-dom';
import { Plus, Package, MapPin, ChevronRight } from 'lucide-react';
import { STATUS_LABELS, STATUS_COLORS } from '../lib/constants';
import { cn } from '../lib/utils';
import { format, isAfter } from 'date-fns';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'archive'>('active');
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Order[];
      setOrders(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredOrders = orders.filter(order => {
    if (activeTab === 'active') {
      return order.status !== 'DELIVERED';
    } else {
      return order.status === 'DELIVERED' && order.confirmed === true;
    }
  });

  const getDeliveryOnTimeStatus = (order: Order) => {
    if (!order.deliveredAt || !order.expectedDeliveryAt) return null;
    const isLate = isAfter(order.deliveredAt.toDate(), order.expectedDeliveryAt.toDate());
    return isLate ? { text: 'DELAYED', color: 'text-red-600 bg-red-50' } : { text: 'ON TIME', color: 'text-emerald-600 bg-emerald-50' };
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b-2 border-slate-100 pb-8">
        <div>
          <p className="text-slate-500 text-sm font-bold uppercase tracking-widest mb-2">Boshqaruv paneli</p>
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setActiveTab('active')}
              className={cn(
                "text-3xl font-black tracking-tight transition-all",
                activeTab === 'active' ? "text-slate-900 underline decoration-slate-900 decoration-4 underline-offset-8" : "text-slate-300 hover:text-slate-500"
              )}
            >
              Faol buyurtmalar
            </button>
            <button 
              onClick={() => setActiveTab('archive')}
              className={cn(
                "text-3xl font-black tracking-tight transition-all",
                activeTab === 'archive' ? "text-slate-900 underline decoration-slate-900 decoration-4 underline-offset-8" : "text-slate-300 hover:text-slate-500"
              )}
            >
              Arxiv
            </button>
          </div>
        </div>
        
        {profile?.role === 'manager' && (
          <button
            onClick={() => navigate('/dashboard/create')}
            className="flex items-center gap-2 rounded-xl bg-slate-900 border-b-4 border-black px-6 py-3 text-sm font-black text-white transition-all hover:bg-black active:border-b-0 active:translate-y-1"
          >
            <Plus size={18} />
            YANGI YARATISH
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em]">Malumotlar sinxronizatsiyasi...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="geo-card py-20 text-center flex flex-col items-center border-dashed border-4 border-slate-100 bg-transparent">
          <div className="w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center mb-6">
            <Package className="text-slate-200" size={40} />
          </div>
          <p className="text-xl font-black text-slate-400 uppercase tracking-tighter">Ro'yxat bo'sh</p>
          <p className="text-slate-400 font-medium text-sm mt-1">Ushbu turkumda buyurtmalar hozircha mavjud emas</p>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-2">
          {filteredOrders.map((order) => {
            const timeStatus = getDeliveryOnTimeStatus(order);
            const colors = STATUS_COLORS[order.status] || { bg: 'bg-slate-100', text: 'text-slate-600', ring: 'ring-slate-200' };
            
            return (
              <motion.div
                key={order.id}
                layout
                whileHover={{ y: -4 }}
                onClick={() => navigate(`/dashboard/order/${order.id}`)}
                className="cursor-pointer geo-card !p-0 overflow-hidden flex flex-col group transition-all hover:shadow-2xl hover:shadow-slate-200 border-2 hover:border-blue-500"
              >
                {/* Header with prominent status */}
                <div className={cn("px-8 py-5 flex items-center justify-between border-b-2", colors.bg, colors.ring.replace('ring-', 'border-'))}>
                   <div className="flex items-center gap-3">
                      <div className={cn("w-3 h-3 rounded-full animate-pulse", order.status === 'DELIVERED' ? 'bg-white' : colors.text.replace('text-', 'bg-'))}></div>
                      <span className={cn("text-sm font-black uppercase tracking-tighter", colors.text)}>
                        {STATUS_LABELS[order.status]}
                      </span>
                   </div>
                   <span className="font-mono text-[11px] font-bold opacity-50 uppercase">#{order.id.slice(0, 8)}</span>
                </div>

                <div className="p-8 space-y-6 flex-1">
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    <h3 className="text-3xl font-black text-slate-900 tracking-tighter shrink-0 group-hover:text-blue-600 transition-colors">
                      {order.clientName}
                    </h3>
                    <div className="bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-2 flex items-center gap-2">
                       <MapPin size={14} className="text-slate-400" />
                       <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">{order.destinationRegion}</span>
                    </div>
                  </div>

                  <div className="grid gap-3 pt-6 border-t border-slate-100">
                     <div className="flex justify-between items-center bg-white border border-slate-100 p-3 rounded-lg shadow-sm">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">YARATILGAN</span>
                        <span className="font-mono text-[11px] font-bold text-slate-700">{format(order.createdAt?.toDate() || new Date(), 'dd.MM.yyyy HH:mm')}</span>
                     </div>
                     <div className="flex justify-between items-center bg-blue-50/30 border border-blue-100 p-3 rounded-lg">
                        <span className="text-[9px] font-black uppercase tracking-widest text-blue-500">KUTILMOQDA (ETA)</span>
                        <span className="font-mono text-[11px] font-bold text-blue-700">{format(order.expectedDeliveryAt?.toDate() || new Date(), 'dd.MM.yyyy HH:mm')}</span>
                     </div>
                     {order.deliveredAt && (
                       <div className="flex justify-between items-center bg-emerald-50 border border-emerald-100 p-3 rounded-lg">
                          <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600">YETKAZILDI (ACTUAL)</span>
                          <span className="font-mono text-[11px] font-bold text-emerald-700">{format(order.deliveredAt.toDate(), 'dd.MM.yyyy HH:mm')}</span>
                       </div>
                     )}
                     
                     {timeStatus && (
                       <div className={cn(
                         "mt-4 py-2 text-center rounded-xl font-black text-[10px] uppercase tracking-[0.2em] border-2",
                         timeStatus.color
                       )}>
                          {timeStatus.text}
                       </div>
                     )}
                  </div>
                </div>

                <div className="px-8 py-4 bg-slate-50 flex items-center justify-end border-t border-slate-100">
                  <div className="flex items-center gap-1 text-slate-900 font-extrabold text-[10px] uppercase tracking-widest group-hover:text-blue-600 transition-colors">
                    Tafsilotlar <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
