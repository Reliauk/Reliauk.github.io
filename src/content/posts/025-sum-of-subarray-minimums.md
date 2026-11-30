---
no: 25
title: 所有子区间最小值之和
category: STACK
date: 2026-11-28
abstract: >-
  本文讨论如何在 $O(n)$ 时间内求出序列所有子区间最小值之和。核心思想是把"枚举区间"转化为"枚举每个元素作为最小值的贡献"，再借助单调栈求出每个元素能够作为最小值的范围。
---

## 题意

给定长度为 $n$ 的整数序列 $a_1, a_2, \dots, a_n$，求所有子区间最小值之和对 $10^9+7$ 取模的结果，即

$$
\sum_{1 \le l \le r \le n} \; \min_{l \le k \le r} a_k \bmod (10^9+7).
$$
数据范围：$1 \le n \le 3 \times 10^5$，$1 \le a_i \le 10^9$。

## 思路

### 贡献法

直接枚举区间需要 $O(n^2)$ 的时间。换一个角度：对每个位置 $i$，统计有多少个区间以 $a_i$ 作为最小值，再把 $a_i$ 乘上这个个数累加起来。为了避免相等元素被重复计数，约定一个区间的最小值取*最左边*的那一个[^tie]。据此定义

$$
L_i = \max\{\, j < i : a_j \le a_i \,\}, \qquad R_i = \min\{\, j > i : a_j < a_i \,\}, \label{eq:LR}
$$
若不存在则分别取 $L_i = 0$、$R_i = n + 1$。

:::lemma{#lem:range}
以 $a_i$ 作为最左最小值的区间，恰好是满足 $L_i < l \le i \le r < R_i$ 的那些 $[l, r]$，共 $(i - L_i)(R_i - i)$ 个。
:::

:::proof
若 $l \le L_i$，区间包含位于 $i$ 左侧且 $a_{L_i} \le a_i$ 的元素，$a_i$ 不是最左最小值；若 $r \ge R_i$，区间包含 $a_{R_i} < a_i$。反之，当 $L_i < l \le i \le r < R_i$ 时，区间内 $i$ 左侧的元素都严格大于 $a_i$，右侧的元素都不小于 $a_i$，故 $a_i$ 是最左最小值。
:::

由引理 \ref{lem:range}，答案可以写成

$$
\mathrm{Ans} = \sum_{i=1}^{n} a_i \,(i - L_i)(R_i - i).
$$

### 单调栈

剩下的问题是对每个 $i$ 求出 $L_i$ 与 $R_i$。从左往右维护一个下标栈，使栈中下标对应的值单调不减：处理 $i$ 时先弹出所有值大于 $a_i$ 的下标，此时栈顶就是 $L_i$。每个下标恰好入栈、出栈各一次，因此总时间为 $O(n)$。

```algorithm title="求 $L_i$ 与 $R_i$"
$S \gets \varnothing$
for $i \gets 1$ to $n$ do
    while $S$ 非空 and $a_{\mathrm{top}(S)} > a_i$ do 弹出栈顶
    $L_i \gets \mathrm{top}(S)$，若 $S$ 为空则 $L_i \gets 0$
    将 $i$ 压入 $S$
end
从右往左对称地求出 $R_i$，弹出条件改为 $a_{\mathrm{top}(S)} \ge a_i$
```

## 实现

```cpp title="C++ 实现"
#include <bits/stdc++.h>
using namespace std;
const long long MOD = 1e9 + 7;

int main() {
    int n; scanf("%d", &n);
    vector<long long> a(n + 2);
    vector<int> L(n + 2), R(n + 2), st;
    for (int i = 1; i <= n; i++) scanf("%lld", &a[i]);
    for (int i = 1; i <= n; i++) {
        while (!st.empty() && a[st.back()] > a[i]) st.pop_back();
        L[i] = st.empty() ? 0 : st.back();
        st.push_back(i);
    }
    st.clear();
    for (int i = n; i >= 1; i--) {
        while (!st.empty() && a[st.back()] >= a[i]) st.pop_back();
        R[i] = st.empty() ? n + 1 : st.back();
        st.push_back(i);
    }
    long long ans = 0;
    for (int i = 1; i <= n; i++)
        ans = (ans + a[i] % MOD * (i - L[i]) % MOD
                   * (R[i] - i)) % MOD;
    printf("%lld\n", ans);
}
```

注意乘法之前先取模：$a_i \bmod p$ 与 $i - L_i$ 的乘积不超过 $3 \times 10^{14}$，不会溢出 64 位整数。

## 复杂度

两次单调栈扫描与一次求和都是线性的，时间复杂度 $O(n)$，空间复杂度 $O(n)$。

## 参考文献 {-}

1. Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, and Clifford Stein. *Introduction to Algorithms*. MIT Press, 3rd edition, 2009.
2. OI Wiki. 单调栈. <https://oi-wiki.org/ds/monotonous-stack/>

[^tie]: 也可以约定取最右边的那一个，只需把 \eqref{eq:LR} 式中两处比较的严格与非严格对调。
