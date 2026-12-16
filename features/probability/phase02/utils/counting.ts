/**
 * 计数工具函数（均使用普通 number，调用方需保证结果小于 2^53）。
 */

export const MAX_SAFE_N = 20;

export function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError("factorial: n 必须是非负整数");
  }
  let result = 1;
  for (let i = 2; i <= n; i += 1) {
    result *= i;
  }
  return result;
}

/** 排列数 A(n,r) = n!/(n-r)!，r>n 时为 0 */
export function permutation(n: number, r: number): number {
  if (r < 0 || r > n) {
    return 0;
  }
  let result = 1;
  for (let i = 0; i < r; i += 1) {
    result *= n - i;
  }
  return result;
}

/** 组合数 C(n,r) = n!/(r!(n-r)!)，r>n 时为 0 */
export function combination(n: number, r: number): number {
  if (r < 0 || r > n) {
    return 0;
  }
  const k = Math.min(r, n - r);
  let result = 1;
  for (let i = 1; i <= k; i += 1) {
    result = (result * (n - k + i)) / i;
  }
  return Math.round(result);
}

/** 重复排列 n^r */
export function permutationWithRepetition(n: number, r: number): number {
  return n ** r;
}

/** 重复组合 C(n+r-1, r) */
export function combinationWithRepetition(n: number, r: number): number {
  if (n <= 0) {
    return r === 0 ? 1 : 0;
  }
  return combination(n + r - 1, r);
}

/** 枚举从 items 中取 r 个的全部排列（不重复使用元素） */
export function listPermutations<T>(items: readonly T[], r: number): T[][] {
  const result: T[][] = [];
  const used = new Array<boolean>(items.length).fill(false);
  const current: T[] = [];

  function walk() {
    if (current.length === r) {
      result.push([...current]);
      return;
    }
    for (let i = 0; i < items.length; i += 1) {
      if (used[i]) {
        continue;
      }
      used[i] = true;
      current.push(items[i]);
      walk();
      current.pop();
      used[i] = false;
    }
  }

  walk();
  return result;
}

/** 枚举从 items 中取 r 个的全部组合（按原顺序，不重复） */
export function listCombinations<T>(items: readonly T[], r: number): T[][] {
  const result: T[][] = [];
  const current: T[] = [];

  function walk(start: number) {
    if (current.length === r) {
      result.push([...current]);
      return;
    }
    for (let i = start; i < items.length; i += 1) {
      current.push(items[i]);
      walk(i + 1);
      current.pop();
    }
  }

  walk(0);
  return result;
}

/** 把数字格式化成带千分位的字符串 */
export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}
