---
title: 速通 高等代数 I
toc: false
---

### 数域 {-}

数域：集合 $\mathbb K$ 满足 $\{0, 1\} \subseteq \mathbb K \subseteq \mathbb C$ 且对加减乘除封闭。

对任意数域 $\mathbb K$，都有 $\mathbb Q \subseteq \mathbb K \subseteq \mathbb C$。高等代数研究的问题都是定义在数域上的。

### 向量 {-}

向量空间：数域 $\mathbb F$（标量）和集合 $V$（向量），其上有加法和数乘满足：
- 加法交换律、加法结合律、数乘结合律、数乘分配律（两种）。
- 零向量（加法的单位元）、负向量（加法逆元）存在。
- 数乘单位律：$\forall v \in V, 1v = v$。

数域 $\mathbb K$ 上的 $n$ 维（标准）向量空间 $\mathbb K^n$ 定义为 $\mathbb K^n$ 上加法逐分量相加、数乘逐分量乘标量。（事实上所有 $\mathbb K$ 上基大小为 $n$ 的向量空间都线性同构于 $\mathbb K^n$，所以这里的定义是自然的。）

在向量空间中，**研究线性相关性 $\Longrightarrow$ 用秩更精确地描述 $\Longrightarrow$ 得到对生成子空间的刻画。**

即，$\alpha$ 表出 $\beta \Longrightarrow \operatorname{rank}(\beta) \leq \operatorname{rank}(\alpha)$，以及 $\operatorname{rank}(\alpha) = \dim \langle \alpha \rangle$。

（这里可能还有一堆小结论，不过都比较 trivial。）

### 矩阵运算 {-}

阶梯形：各行主元递增。简化行阶梯形：阶梯形、主元为 $1$、主元所在列其余元素为 $0$。

**左行右列**：左乘 $\Longleftrightarrow$ 变换行；右乘 $\Longleftrightarrow$ 变换列。

伴随矩阵：$A^* = \{A_{j, i}\}, A A^* = A^*A = |A|I$。

行列式计算：
- 定义、消元、固定一行用线性性展开。
- 展开定理：$\sum_{j} c_j A_{i, j} = $ 把 $A$ 的第 $i$ 行换成 $c$ 后的行列式。
- Laplace 定理：固定 $k$ 行，$|A| = \sum_{\text{任选 } k \text{ 列}} \text{交叉的 } k \text{ 阶子式 } \times \text{ 其代数余子式}$。
- 凑 Vandermonde：对 $a_{i, j} = \alpha_j^{i-1}$，有 $|A| = \prod_{1 \leq j < i \leq n} (\alpha_i - \alpha_j)$。
- Binet-Cauchy：$A,B^{\textsf T}\in\mathbb K^{n\times m}, |AB|=\sum_{S \subseteq [m], |S| = n} A\binom{[n]}SB\binom{S}{[n]}$。

**打洞技巧**：$\small \begin{pmatrix}I & 0 \\ -CA^{-1} & I\end{pmatrix}\begin{pmatrix}A & B \\ C & D\end{pmatrix} = \begin{pmatrix}A & B\\ 0 & D-CA^{-1}B\end{pmatrix}$。（本质：对分块矩阵消元。）

矩阵秩的常用不等式：

- $\operatorname{rank}(AB) \leq\min(\operatorname{rank}(A), \operatorname{rank}(B))$。$\operatorname{rank}(A + B) \leq \operatorname{rank}(A) + \operatorname{rank}(B)$。
- $\operatorname{rank}(A) + \operatorname{rank}(B) \leq n + \operatorname{rank}(AB)$（证明考虑打洞）。$AB = 0$ 的弱化版用解空间证。

线性映射视角：
- 在 $\mathbb K^n$ 和 $\mathbb K^m$ 分别指定一组基，$A \in \mathbb K^{m \times n}$ 就由线性映射 $f\colon \mathbb K^n \to \mathbb K^m$ 唯一确定。
- 矩阵的列空间为 $\operatorname{Im} A$，解空间为 $\operatorname{Ker}A$。$\dim(\operatorname{Im}A) + \dim(\operatorname{Ker} A) = n$。

### 线性方程组 {-}

消成阶梯形，判断解的情况。消成简化行阶梯形，读出主变量、自由未知量、一般解。

Cramer 法则：对 $n$ 元 $n$ 个方程的方程组 $AX = \beta$：
- 有唯一解 $\Longleftrightarrow |A| \ne 0$。
- 令 $B_j$ 为把 $A$ 的第 $j$ 列替换成 $\beta$ 得到的矩阵，唯一解为 $x_j = \frac{|B_j|}{|A|}$。

对于 $n$ 元齐次线性方程组 $A$，其解集为 $\mathbb K^n$ 的子空间，称其为解空间 $W$。$W$ 的任意基称为基础解系，$\dim W = n - \operatorname{rank}(A)$。求法：
- 把矩阵化成简化行阶梯形，写出一般解。
- 依次让每个自由未知量取 $1$，其余取 $0$，就得到 $n-\operatorname{rank}(A)$ 个解向量。

非齐次线性方程组 $AX = \beta$：求其导出组 $AX = 0$ 的解空间，再拼上特解即可。

### 矩阵分类 {-}

研究矩阵关于一些可逆变换的等价类。**代表元和不变量比较重要。**

**相抵**：经过初等行列变换相等。**相抵 $\Longleftrightarrow$ 秩相同**。相抵标准形：$\operatorname{diag}\{I_r, 0\}$。
- 线性映射视角：**同一个线性映射，两边各自换基**。

广义逆 $A^-$：$AXA = A$ 的解。广义逆用于 $A$ 不可逆时解 $AX = \beta$：
- $AX = \beta$ 有解 $\Longleftrightarrow \beta = A A^- \beta$。若有解，通解为 $X = A^-\beta$。
- 设 $A$ 的相抵标准形式为 $A = P\operatorname{diag}\{I_r, 0\}Q$，则 $A^-$ 的通解为 $Q^{-1}{\small\begin{pmatrix}I_r & B \\ C & D\end{pmatrix}}P^{-1}$。

**相似**：对于方阵 $A, B$，若存在可逆方阵 $P$ 使 $P^{-1}AP = B$，则 $A \sim B$。
- 不变量：**行列式、秩、迹、特征多项式**。相似标准形：对角矩阵。
- 线性映射视角：**同一个线性变换换基**。

对角化：求矩阵相似标准形的过程。（本质：求所有**特征子空间**。）
- 计算特征多项式 $|\lambda I - A|$ 在 $\mathbb K$ 下的所有根，它们即为所有特征值。
- 对每个特征值 $\lambda$，$(\lambda I - A)X = 0$ 的解空间即为该特征值对应的特征子空间。
- $A$ 可对角化 $\Longleftrightarrow$ 特征子空间维数和为 $n$。若成立，接下来求出各特征子空间的基。
- 设所有基拼在一起为 $P = (\alpha_1, \ldots, \alpha_n)$，有 $P^{-1}AP = \operatorname{diag}\{\lambda_1, \ldots, \lambda_n\}$。

**合同**：对于方阵 $A, B$，若存在可逆方阵 $P$ 使 $P^{\textsf T}AP = B$，则 $A \simeq B$。
- **对称矩阵 $A, B$ 对应的二次型等价（对变量做非退化线性替换）$\Longleftrightarrow A \simeq B$**。
- 合同标准形：对角矩阵。（在对称矩阵上，即二次型标准形：只含平方项。）
- 线性映射视角：非退化线性替换为过渡矩阵，合同为同一个双线性函数换基。

矩阵的成对初等行、列变换法：求任意对称矩阵的合同标准形。
- 手算：配方。机械方法：做成对初等行、列变换，用 $I$ 记录其中的列变换。
- 由于**秩是合同的不变量**，最终系数不为 $0$ 的平方项个数恒定。也称为二次型的秩。

### 实空间 {-}

$\R^n$ 标准内积：$(\alpha, \beta) = \alpha^{\textsf T}\beta$。称内积为零的向量**正交**。

**正交向量组必线性无关**。如果 $\mathbb R^n$ 的一组基是单位正交向量组，称其为标准正交基。

Schmidt 正交化：把任意线性无关向量组 $(\alpha_1, \ldots, \alpha_k)$ 变成正交的：
- $\forall i = 1, 2, \ldots, k, \beta_i = \alpha_i - \sum_{j<i} \frac{(\alpha_i, \beta_j)}{(\beta_j, \beta_j)} \beta_j$。（本质：依次扣除已有向量的投影。）

**正交矩阵**：矩阵 $A \in \R^{n \times n}$ 满足 $A^{\textsf T} A = I$。
- 正交性对乘除转置封闭。
- $A$ 是正交矩阵 $\Longleftrightarrow$ **其行(列)向量为标准正交基**。

**正交相似**：存在正交矩阵 $T$ 使得 $T^{-1}AT = B$。与相似有类似的“对角化”定义。
- **实对称矩阵一定能正交对角化**。过程：把普通对角化流程中的基改为标准正交基。
- 由于正交矩阵的性质，正交对角化其实也是求**合同标准形**。

**惯性定理**：所有实二次型有唯一的**规范形**，形如 $z_1^2+\ldots+z_p^2-z_{p+1}^2-\ldots-z_r^2$。
- 这里的 $p$ 称为正惯性指数，$r - p$ 称为负惯性指数，$2p - r$ 称为符号差。
- **实对称矩阵合同 $\Longleftrightarrow$ 实二次型等价 $\Longleftrightarrow$ $(r, p)$ 相同**。

**实二次型正定**：$\forall \alpha \ne 0, \alpha^{\textsf T}A\alpha > 0$。类似有定义负定、半正(负)定、不定。
- 分析规范形即知如何使用 $(r, p)$ 判断。
- 一些其他判定：正定 $\Longleftrightarrow$ 特征值全正 $\Longleftrightarrow$ 顺序主子式全正。

**奇异值分解**：$A = U\begin{pmatrix}\Sigma & 0 \\ 0 & 0\end{pmatrix}V^{\textsf T}$，$U, V$ 正交，$\Sigma = \operatorname{diag}\{\sigma_1, \ldots, \sigma_r\}$，$\sigma_i > 0$。
- 本质：不一定对称的实矩阵的“对角化”。求法：正交对角化 $A^{\textsf T}A$ 得 $V$ 和 $\sigma_i = \sqrt{\lambda_i}$（从大到小排）；$u_i = Av_i / \sigma_i$；再把 $U$ 补成标准正交基（列方程求基础解系再单位正交化）。
- 可以视为正交相抵的标准形，完全不变量为奇异值（含重数）。

**极分解**：所有 $n$ 阶实方阵可以分解成正交矩阵 $W$ 乘半正定矩阵 $H$，$H$ 唯一。
- 求法：奇异值分解 $A = U \Sigma V^{\textsf T}, W = UV^{\textsf T}, H = V\Sigma V^{\textsf T}$。

### 复空间 {-}

原先的内积不满足正定性，改成 $(\alpha, \beta) = \alpha^*\beta$，其中 $\alpha^* = \bar{\alpha}^{\textsf T}$。

复空间 Schmidt：把 $\frac{(\alpha_i, \beta_j)}{(\beta_j, \beta_j)}$ 改为 $\frac{(\beta_j, \alpha_i)}{(\beta_j, \beta_j)}$。

**复合同**：在 Hermite 上完全不变量为 $(r, p)$。（对比：复对称矩阵合同完全不变量为 $r$。）

**Hermite 矩阵**：实对称矩阵的复空间版，$H^* = H$。
- 性质：$\forall X, X^*HX \in \R$。特征值全实。不同特征值的特征向量正交。
- 设**酉矩阵**为正交矩阵的复空间版（$U^*U=I$），Hermite 矩阵一定可以酉对角化。
- 过程：与正交对角化一致，Schmidt 用复空间版。最终得到 $U^*HU=\operatorname{diag}(\lambda)$。
- Hermite 矩阵正定 $\Longleftrightarrow$ 特征值全正 $\Longleftrightarrow$ $H$ 复合同 $I$ $\Longleftrightarrow$ 顺序主子式全正。
- **平方根**：若 $H$ 半正定，有唯一半正定矩阵 $S$ 满足 $S^2 = H$。

**奇异值分解和极分解**：同实数。（内积、正交都改为复数内积和酉。）