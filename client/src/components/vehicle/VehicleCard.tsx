import { Link } from 'react-router-dom';
import { MapPin, Star, Users, Fuel, Settings2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn, formatPrice, FALLBACK_CAR_IMAGE } from '@/lib/utils';
import { IVehicle } from '@/types';
import { fuelLabel, transmissionLabel } from './labels';

interface VehicleCardProps {
  vehicle: IVehicle;
  /** Query string (e.g. selected dates) carried over to the details page. */
  linkSearch?: string;
  layout?: 'grid' | 'row';
}

export default function VehicleCard({ vehicle, linkSearch = '', layout = 'grid' }: VehicleCardProps) {
  const { t, tx } = useLanguage();
  const row = layout === 'row';

  return (
    <Link
      to={`/vehicles/${vehicle._id}${linkSearch}`}
      className={cn(
        'group card overflow-hidden flex hover:shadow-soft-lg hover:-translate-y-0.5 hover:border-gray-200',
        row ? 'flex-col sm:flex-row' : 'flex-col'
      )}
    >
      <div className={cn('relative overflow-hidden bg-secondary-100', row ? 'sm:w-72 aspect-[16/10] sm:aspect-auto' : 'aspect-[16/10]')}>
        <img
          src={vehicle.images?.[0] || FALLBACK_CAR_IMAGE}
          alt={vehicle.title}
          loading="lazy"
          onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_CAR_IMAGE; }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className="absolute top-3 left-3 badge bg-white/90 backdrop-blur text-secondary-800 shadow-sm">
          {t(`category.${vehicle.category}` as never)}
        </span>
        {vehicle.rating > 0 && (
          <span className="absolute top-3 right-3 badge bg-white/90 backdrop-blur text-secondary-800 shadow-sm">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            {vehicle.rating.toFixed(1)}
            <span className="text-secondary-400 font-medium">({vehicle.numReviews})</span>
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-secondary-900 truncate">{vehicle.title}</h3>
            <p className="text-sm text-secondary-500 truncate">{vehicle.brand} {vehicle.model} · {vehicle.year}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-secondary-500">
          <span className="flex items-center gap-1"><Settings2 className="w-3.5 h-3.5" />{transmissionLabel(vehicle.transmission, tx)}</span>
          <span className="flex items-center gap-1"><Fuel className="w-3.5 h-3.5" />{fuelLabel(vehicle.fuelType, tx)}</span>
          <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{vehicle.seats}</span>
        </div>

        <div className="flex items-end justify-between mt-auto pt-4">
          <span className="flex items-center gap-1 text-xs text-secondary-500 min-w-0">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">{vehicle.location}</span>
          </span>
          <div className="text-right flex-shrink-0">
            <span className="text-lg font-extrabold text-secondary-900">{formatPrice(vehicle.dailyPrice)}</span>
            <span className="text-xs text-secondary-400"> / {tx('ditë', 'day')}</span>
          </div>
        </div>
        {(vehicle.weeklyDiscount > 0 || vehicle.monthlyDiscount > 0) && (
          <p className="text-[11px] font-semibold text-accent-700 mt-1 text-right">
            {vehicle.weeklyDiscount > 0
              ? tx(`-${vehicle.weeklyDiscount}% për 7+ ditë`, `-${vehicle.weeklyDiscount}% for 7+ days`)
              : tx(`-${vehicle.monthlyDiscount}% për 30+ ditë`, `-${vehicle.monthlyDiscount}% for 30+ days`)}
          </p>
        )}
      </div>
    </Link>
  );
}

export function VehicleCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-[16/10] rounded-none" />
      <div className="p-4 space-y-3">
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton h-3 w-1/2" />
        <div className="skeleton h-3 w-3/4" />
        <div className="flex justify-between pt-2">
          <div className="skeleton h-3 w-1/4" />
          <div className="skeleton h-5 w-1/4" />
        </div>
      </div>
    </div>
  );
}
