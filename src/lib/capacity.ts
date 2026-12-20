export interface Appliance {
  id: string;
  label: string;
  watts: number;
  /** Có động cơ: dòng khởi động lớn nên nhân hệ số cao hơn */
  motor: boolean;
}

/** Công suất điện tham khảo của thiết bị phổ biến */
export const appliances: Appliance[] = [
  { id: "ac-9", label: "Điều hoà 9.000 BTU", watts: 900, motor: true },
  { id: "ac-12", label: "Điều hoà 12.000 BTU", watts: 1200, motor: true },
  { id: "ac-18", label: "Điều hoà 18.000 BTU", watts: 1800, motor: true },
  { id: "fridge", label: "Tủ lạnh", watts: 200, motor: true },
  { id: "freezer", label: "Tủ đông", watts: 300, motor: true },
  { id: "washer", label: "Máy giặt", watts: 500, motor: true },
  { id: "pump", label: "Máy bơm nước", watts: 750, motor: true },
  { id: "heater", label: "Bình nóng lạnh", watts: 2500, motor: false },
  { id: "induction", label: "Bếp từ", watts: 2000, motor: false },
  { id: "rice", label: "Nồi cơm điện", watts: 800, motor: false },
  { id: "tv", label: "TV", watts: 150, motor: false },
  { id: "pc", label: "Máy tính bàn", watts: 300, motor: false },
  { id: "light", label: "Đèn, quạt (mỗi phòng)", watts: 100, motor: false },
];

const RESISTIVE_FACTOR = 1.5;
const MOTOR_FACTOR = 2;
const STANDARD_SIZES = [3, 5, 7.5, 10, 15, 20, 25, 30, 50];

export function recommendCapacity(quantities: Record<string, number>) {
  let totalWatts = 0;
  let neededVa = 0;
  for (const { id, watts, motor } of appliances) {
    const load = watts * (quantities[id] ?? 0);
    totalWatts += load;
    neededVa += load * (motor ? MOTOR_FACTOR : RESISTIVE_FACTOR);
  }
  const neededKva = neededVa / 1000;
  return {
    totalWatts,
    neededKva,
    /** null = vượt dải 1 pha, cần khảo sát */
    size: STANDARD_SIZES.find((s) => s >= neededKva) ?? null,
  };
}
