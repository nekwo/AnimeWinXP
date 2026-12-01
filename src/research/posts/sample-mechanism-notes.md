---
title: "Mechanism Design & Allocation Notes"
date: "2026-11-28"
category: "01 - Economics & Systems"
order: 1
tags: ["mechanism-design", "incentives", "vcg", "game-theory"]
summary: "Working notes on incentive-compatible allocation rules, Vickrey-Clarke-Groves (VCG) transfers, and budget-balance tradeoffs in multi-agent resource markets."
---

## 1. Problem Setup

Consider a finite set of agents $N = \{1, \dots, n\}$ and a set of feasible outcomes $\mathcal{X}$. Each agent $i \in N$ holds a private valuation function $v_i : \mathcal{X} \to \mathbb{R}$ drawn from type space $\Theta_i$. A direct-revelation mechanism $(f, p)$ maps reported valuations $\hat{v} = (\hat{v}_1, \dots, \hat{v}_n)$ to an outcome $x = f(\hat{v}) \in \mathcal{X}$ and a payment vector $p(\hat{v}) \in \mathbb{R}^n$.

Under quasilinear utility, agent $i$'s payoff from reporting $\hat{v}_i$ when others report $\hat{v}_{-i}$ is:

$$
u_i(\hat{v}_i, \hat{v}_{-i}; v_i) = v_i\big(f(\hat{v}_i, \hat{v}_{-i})\big) - p_i(\hat{v}_i, \hat{v}_{-i}).
$$

## 2. Dominant-Strategy Incentive Compatibility

A mechanism is **Dominant-Strategy Incentive Compatible (DSIC)** if truthful reporting maximizes each agent's utility regardless of what other agents report:

$$
v_i\big(f(v_i, \hat{v}_{-i})\big) - p_i(v_i, \hat{v}_{-i}) \;\ge\; v_i\big(f(\hat{v}_i, \hat{v}_{-i})\big) - p_i(\hat{v}_i, \hat{v}_{-i}) \quad \forall i, v_i, \hat{v}_i, \hat{v}_{-i}.
$$

### The Groves & Clarke Pivot Rule

To align each agent's objective with total social welfare $\sum_{j \in N} v_j(x)$, the **Vickrey-Clarke-Groves (VCG)** mechanism selects the welfare-maximizing allocation:

$$
x^*(\hat{v}) \in \arg\max_{x \in \mathcal{X}} \sum_{j \in N} \hat{v}_j(x),
$$

and charges each agent the externality they impose on everyone else via the Clarke pivot payment:

$$
p_i^{\text{VCG}}(\hat{v}) = \max_{x \in \mathcal{X}} \sum_{j \neq i} \hat{v}_j(x) - \sum_{j \neq i} \hat{v}_j\big(x^*(\hat{v})\big).
$$

## 3. Mechanism Properties Comparison

The classic impossibility results (Myerson-Satterthwaite, Green-Laffont) highlight why no single mechanism simultaneously satisfies efficiency, DSIC, individual rationality, and strict budget balance in general bilateral or combinatorial settings:

| Mechanism | Efficiency | Incentive Compatibility | Individual Rationality | Budget Balance |
| :--- | :--- | :--- | :--- | :--- |
| **VCG (Clarke Pivot)** | Allocatively Efficient | DSIC | Yes (non-negative $v_i$) | Weakly ($\sum p_i \ge 0$) |
| **First-Price Sealed-Bid** | Symmetric equilibria only | Bayes-Nash (shaded bids) | Yes | Revenue > 0 |
| **Posted-Price Sequential** | Approximate | DSIC (take-it-or-leave-it) | Yes | Exact transfer |
| **McAfee Double Auction** | Asymptotically efficient | DSIC (trade reduction) | Yes | Weakly ($\ge 0$ surplus) |

## 4. Reference Implementation

Below is a compact Python snippet computing Clarke pivot payments for a discrete outcome space $\mathcal{X}$:

```python
from typing import Dict, List, Tuple


def vcg_allocation(
    valuations: List[Dict[str, float]],
    outcomes: List[str],
) -> Tuple[str, List[float]]:
    """Compute welfare-maximizing outcome and Clarke pivot payments."""
    best_outcome = max(
        outcomes,
        key=lambda x: sum(v[x] for v in valuations),
    )

    payments: List[float] = []
    for i in range(len(valuations)):
        without_i = max(
            sum(v[x] for j, v in enumerate(valuations) if j != i)
            for x in outcomes
        )
        others_with_i = sum(
            v[best_outcome] for j, v in enumerate(valuations) if j != i
        )
        payments.append(without_i - others_with_i)

    return best_outcome, payments
```

## 5. Practical Takeaways

1. **Separable externality computation** scales cleanly when the allocation problem reduces to a linear program or bipartite matching, though combinatorial domains quickly hit $\mathsf{NP}$-hardness.
2. **Sybil vulnerability**: Unlike single-item second-price auctions, VCG in combinatorial settings is not collusion-proof or false-name-proof—submodular valuations or core-selecting payments are often needed in practice.
3. **Approximate winners break DSIC**: Replacing exact $\arg\max$ with a heuristic optimizer generally destroys truthfulness unless the approximation satisfies *maximal-in-range* or monotonicity conditions.
