/** A whole number from the address, or `otherwise` when it is none or outside of the limits. */
export function numberIn(
  text: string | undefined,
  min: number,
  max: number,
  otherwise: number,
): number {
  const value = Number(text);
  return text && Number.isInteger(value) && value >= min && value <= max ? value : otherwise;
}
