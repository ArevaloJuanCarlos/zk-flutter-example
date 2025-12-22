import WiraModule from './NativeWiraModule';

export function multiply(a: number, b: number): number {
  return WiraModule.multiply(a, b);
}
