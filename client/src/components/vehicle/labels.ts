type Tx = (sq: string, en: string) => string;

export const fuelLabel = (fuel: string, tx: Tx) =>
  ({
    petrol: tx('Benzinë', 'Petrol'),
    diesel: tx('Naftë', 'Diesel'),
    electric: tx('Elektrike', 'Electric'),
    hybrid: tx('Hibride', 'Hybrid'),
  }[fuel] || fuel);

export const transmissionLabel = (tr: string, tx: Tx) =>
  ({ manual: tx('Manuale', 'Manual'), automatic: tx('Automatike', 'Automatic') }[tr] || tr);

export const FEATURES: { value: string; sq: string; en: string }[] = [
  { value: 'AC', sq: 'Klimë', en: 'Air conditioning' },
  { value: 'GPS', sq: 'GPS / Navigim', en: 'GPS' },
  { value: 'Bluetooth', sq: 'Bluetooth', en: 'Bluetooth' },
  { value: 'USB', sq: 'USB / Karikues', en: 'USB charging' },
  { value: 'Apple CarPlay', sq: 'Apple CarPlay / Android Auto', en: 'Apple CarPlay / Android Auto' },
  { value: 'Heated Seats', sq: 'Ulëse me ngrohje', en: 'Heated seats' },
  { value: 'Sunroof', sq: 'Kulm panoramik', en: 'Sunroof' },
  { value: 'Cruise Control', sq: 'Tempomat', en: 'Cruise control' },
  { value: 'Parking Sensors', sq: 'Sensorë parkimi', en: 'Parking sensors' },
  { value: 'Backup Camera', sq: 'Kamerë mbrapa', en: 'Backup camera' },
  { value: 'Leather Seats', sq: 'Ulëse lëkure', en: 'Leather seats' },
  { value: 'Child Seat', sq: 'Ulëse për fëmijë', en: 'Child seat' },
  { value: '4x4', sq: '4x4', en: '4x4' },
];

export const featureLabel = (value: string, tx: Tx) => {
  const f = FEATURES.find((x) => x.value === value);
  return f ? tx(f.sq, f.en) : value;
};
