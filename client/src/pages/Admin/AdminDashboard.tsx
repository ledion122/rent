import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Users, Car, Building2, Check, X, DollarSign, Calendar, KeyRound, Clock, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { useLanguage } from '@/contexts/LanguageContext';
import { adminService } from '@/services/adminService';
import { formatPrice, getErrorMessage, FALLBACK_CAR_IMAGE, formatDate } from '@/lib/utils';
import { Avatar, Badge, Button, EmptyState, LoadingSpinner, Modal } from '@/components/ui';
import { IBusiness, IUser, IVehicle } from '@/types';

interface MonthBucket { _id: { year: number; month: number }; count: number; revenue?: number }
interface Analytics {
  totalUsers: number; totalBusinesses: number; totalVehicles: number; totalBookings: number; completedBookings: number;
  pendingVehicles: number; pendingVerifications: number; totalRevenue: number; activeRentals: number;
  mostRented: { _id: { title?: string; brand?: string; model?: string } | null; count: number }[];
  userGrowth: MonthBucket[]; bookingTrends: MonthBucket[]; vehicleCategories: { _id: string; count: number }[];
}

const MONTHS = ['Jan', 'Shk', 'Mar', 'Pri', 'Maj', 'Qer', 'Kor', 'Gus', 'Sht', 'Tet', 'Nën', 'Dhj'];
const toSeries = (rows: MonthBucket[] = []) =>
  [...rows].reverse().map((r) => ({ label: `${MONTHS[r._id.month - 1]} ${String(r._id.year).slice(2)}`, count: r.count, revenue: r.revenue || 0 }));
const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6'];

const statusVariant = (s: string) => (s === 'verified' || s === 'approved' ? 'accent' : s === 'pending' ? 'warning' : 'danger');

export default function AdminDashboard() {
  const { t, tx } = useLanguage();
  const location = useLocation();
  const tab = location.pathname.split('/')[2] || 'dashboard';
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<IUser[]>([]);
  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [businesses, setBusinesses] = useState<IBusiness[]>([]);
  const [licenseUser, setLicenseUser] = useState<IUser | null>(null);

  const load = useCallback(async () => {
    try {
      const [a, u, v, b] = await Promise.all([
        adminService.getAnalytics(),
        adminService.getUsers().catch(() => ({ data: { users: [] } })),
        adminService.getVehicles().catch(() => ({ data: { vehicles: [] } })),
        adminService.getBusinesses().catch(() => ({ data: { businesses: [] } })),
      ]);
      setAnalytics(a.data.analytics);
      setUsers(u.data.users || []);
      setVehicles(v.data.vehicles || []);
      setBusinesses(b.data.businesses || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner size="lg" className="h-96" />;

  if (tab === 'users') {
    return users.length === 0 ? <EmptyState icon={<Users className="w-12 h-12" />} title={tx('Asnjë përdorues', 'No users')} /> : (
      <div className="card divide-y divide-gray-100">
        {users.map((u) => (
          <div key={u._id} className="p-4 flex flex-wrap items-center gap-3">
            <Avatar src={u.profilePhoto} firstName={u.firstName} lastName={u.lastName} />
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{u.firstName} {u.lastName}</p>
              <p className="text-xs text-secondary-500">{u.email} · {u.role} · {tx('regjistruar', 'joined')} {formatDate(u.createdAt)}</p>
            </div>
            {(u.driverLicense?.frontImage || u.driverLicense?.backImage) && (
              <Button size="sm" variant="outline" onClick={() => setLicenseUser(u)}>{tx('Shiko patentën', 'View licence')}</Button>
            )}
            <Badge variant={statusVariant(u.verificationStatus)}>{u.verificationStatus}</Badge>
            {u.verificationStatus !== 'verified' && <Button size="sm" variant="success" onClick={() => act(() => adminService.verifyUser(u._id), tx('U verifikua', 'Verified'))}><Check className="w-3.5 h-3.5" /></Button>}
            {u.verificationStatus !== 'rejected' && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => act(() => adminService.rejectUser(u._id), tx('U refuzua', 'Rejected'))}><X className="w-3.5 h-3.5" /></Button>}
          </div>
        ))}
        <Modal isOpen={!!licenseUser} onClose={() => setLicenseUser(null)} title={`${licenseUser?.firstName ?? ''} ${licenseUser?.lastName ?? ''}`} size="lg">
          <div className="grid sm:grid-cols-2 gap-4">
            {[licenseUser?.driverLicense?.frontImage, licenseUser?.driverLicense?.backImage].map((src, i) => (
              src ? <img key={i} src={src} alt="" className="rounded-xl w-full object-cover" /> : <div key={i} className="rounded-xl bg-secondary-100 aspect-[16/10] flex items-center justify-center text-sm text-secondary-400">{tx('Mungon', 'Missing')}</div>
            ))}
          </div>
        </Modal>
      </div>
    );
  }

  if (tab === 'vehicles') {
    return vehicles.length === 0 ? <EmptyState icon={<Car className="w-12 h-12" />} title={tx('Asnjë automjet', 'No cars')} /> : (
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {vehicles.map((v) => (
          <div key={v._id} className="card overflow-hidden">
            <img src={v.images?.[0] || FALLBACK_CAR_IMAGE} alt={v.title} className="w-full aspect-[16/10] object-cover" />
            <div className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{v.title}</p>
                  <p className="text-xs text-secondary-500">{v.owner?.firstName} {v.owner?.lastName} · {formatPrice(v.dailyPrice)}/{tx('ditë', 'day')}</p>
                </div>
                <Badge variant={statusVariant(v.status)}>{v.status}</Badge>
              </div>
              <div className="flex gap-2">
                <Link to={`/vehicles/${v._id}`} className="btn-outline px-3 py-1.5 text-xs rounded-lg"><ExternalLink className="w-3.5 h-3.5" />{tx('Shiko', 'View')}</Link>
                {v.status !== 'approved' && <Button size="sm" variant="success" onClick={() => act(() => adminService.approveVehicle(v._id), tx('U aprovua', 'Approved'))}><Check className="w-3.5 h-3.5" />{tx('Aprovo', 'Approve')}</Button>}
                {v.status !== 'rejected' && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => act(() => adminService.rejectVehicle(v._id), tx('U hoq nga kërkimi', 'Removed from search'))}><X className="w-3.5 h-3.5" />{tx('Refuzo', 'Reject')}</Button>}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tab === 'businesses') {
    return businesses.length === 0 ? <EmptyState icon={<Building2 className="w-12 h-12" />} title={tx('Asnjë biznes', 'No businesses')} /> : (
      <div className="card divide-y divide-gray-100">
        {businesses.map((b) => (
          <div key={b._id} className="p-4 flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center"><Building2 className="w-5 h-5" /></span>
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{b.companyName}</p>
              <p className="text-xs text-secondary-500">{b.city} · {b.totalVehicles || 0} {tx('automjete', 'cars')}</p>
            </div>
            <Badge variant={statusVariant(b.verificationStatus)}>{b.verificationStatus}</Badge>
            {b.verificationStatus !== 'verified' && <Button size="sm" variant="success" onClick={() => act(() => adminService.verifyBusiness(b._id), tx('U verifikua', 'Verified'))}><Check className="w-3.5 h-3.5" /></Button>}
          </div>
        ))}
      </div>
    );
  }

  const a = analytics;
  const bookingSeries = toSeries(a?.bookingTrends);
  const userSeries = toSeries(a?.userGrowth);

  const cards = [
    { label: t('admin.totalUsers'), value: a?.totalUsers ?? 0, icon: Users, color: 'bg-blue-50 text-blue-600', hint: `${a?.pendingVerifications ?? 0} ${tx('për verifikim', 'to verify')}` },
    { label: tx('Automjete', 'Cars'), value: a?.totalVehicles ?? 0, icon: Car, color: 'bg-green-50 text-green-600', hint: `${a?.pendingVehicles ?? 0} ${tx('në pritje', 'pending')}` },
    { label: t('admin.totalBookings'), value: a?.totalBookings ?? 0, icon: Calendar, color: 'bg-violet-50 text-violet-600', hint: `${a?.completedBookings ?? 0} ${tx('të përfunduara', 'completed')}` },
    { label: tx('Në qira tani', 'On rent now'), value: a?.activeRentals ?? 0, icon: KeyRound, color: 'bg-amber-50 text-amber-600' },
    { label: t('admin.totalRevenue'), value: formatPrice(a?.totalRevenue ?? 0), icon: DollarSign, color: 'bg-emerald-50 text-emerald-600', hint: tx('vetëm të paguarat', 'paid only') },
  ];

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <span className={`w-10 h-10 rounded-xl ${c.color} flex items-center justify-center mb-3`}><c.icon className="w-5 h-5" /></span>
            <p className="text-2xl font-extrabold">{c.value}</p>
            <p className="text-sm text-secondary-500">{c.label}</p>
            {c.hint && <p className="text-xs text-secondary-400 mt-0.5 flex items-center gap-1"><Clock className="w-3 h-3" />{c.hint}</p>}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-bold mb-4">{tx('Rezervime dhe vlera sipas muajit', 'Bookings and value by month')}</h3>
          <div className="h-64">
            {bookingSeries.length === 0 ? <EmptyState title={tx('Ende pa të dhëna', 'No data yet')} /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bookingSeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="l" tick={{ fontSize: 12 }} allowDecimals={false} />
                  <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value: number, name: string) => (name === 'revenue' ? formatPrice(value) : value)} />
                  <Legend formatter={(v) => (v === 'revenue' ? tx('Vlera (€)', 'Value (€)') : tx('Rezervime', 'Bookings'))} />
                  <Bar yAxisId="l" dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  <Bar yAxisId="r" dataKey="revenue" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-bold mb-4">{tx('Përdorues të rinj', 'New users')}</h3>
          <div className="h-64">
            {userSeries.length === 0 ? <EmptyState title={tx('Ende pa të dhëna', 'No data yet')} /> : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={userSeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" name={tx('Përdorues', 'Users')} stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-bold mb-4">{tx('Kategoritë', 'Categories')}</h3>
          <div className="h-64">
            {(a?.vehicleCategories || []).length === 0 ? <EmptyState title={tx('Ende pa të dhëna', 'No data yet')} /> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={(a?.vehicleCategories || []).map((c) => ({ name: t(`category.${c._id}` as never), value: c.count }))} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={2}>
                    {(a?.vehicleCategories || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-bold mb-4">{tx('Më të rezervuarat', 'Most booked')}</h3>
          {(a?.mostRented || []).filter((m) => m._id).length === 0 ? <p className="text-sm text-secondary-500">{tx('Ende pa rezervime.', 'No bookings yet.')}</p> : (
            <ol className="space-y-2">
              {(a?.mostRented || []).filter((m) => m._id).map((m, i) => (
                <li key={i} className="flex items-center justify-between p-3 bg-secondary-50 rounded-xl text-sm">
                  <span className="font-medium truncate">{i + 1}. {m._id?.title || `${m._id?.brand} ${m._id?.model}`}</span>
                  <span className="font-bold text-primary-600 flex-shrink-0">{m.count}×</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
