export type Point = {
  x: number;
  y: number;
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export const average = (values: number[]) => (values.length ? sum(values) / values.length : 0);

// Least-squares straight line.
export function fitLine(points: Point[]): (x: number) => number {
  const meanX = average(points.map(({ x }) => x));
  const meanY = average(points.map(({ y }) => y));
  const covariance = sum(points.map(({ x, y }) => (x - meanX) * (y - meanY)));
  const variance = sum(points.map(({ x }) => (x - meanX) ** 2));
  const slope = variance ? covariance / variance : 0;
  return (x) => meanY + slope * (x - meanX);
}
