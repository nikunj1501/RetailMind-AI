const { extractTransactionBaskets } = require('./dataPipeline');

/**
 * PRODUCT ASSOCIATION MINING ENGINE (APRIORI ALGORITHM)
 * Calculates Support, Confidence, and Lift across actual transaction baskets.
 * 
 * Support(A -> B) = count(A & B) / total_transactions
 * Confidence(A -> B) = count(A & B) / count(A)
 * Lift(A -> B) = Confidence(A -> B) / Support(B)
 * 
 * Lift > 1.0 indicates a positive association (co-occurrence greater than chance).
 */

async function mineAssociationRules(options = {}) {
  const minSupport = options.minSupport || 0.05; // 5% minimum support
  const minConfidence = options.minConfidence || 0.20; // 20% minimum confidence
  const minLift = options.minLift || 1.05; // Lift > 1.05

  const baskets = await extractTransactionBaskets();
  const totalTransactions = baskets.length;

  if (totalTransactions < 3) {
    return {
      status: 'INSUFFICIENT_DATA',
      message: 'At least 3 transaction baskets required for association mining.',
      totalTransactions,
      rules: [],
      frequentItemsets: [],
    };
  }

  // 1. Calculate single item frequencies
  const itemCounts = {};
  for (const basket of baskets) {
    for (const item of basket.items) {
      itemCounts[item] = (itemCounts[item] || 0) + 1;
    }
  }

  // Filter 1-itemsets meeting minimum support
  const frequent1Itemsets = {};
  for (const [item, count] of Object.entries(itemCounts)) {
    const support = count / totalTransactions;
    if (support >= minSupport) {
      frequent1Itemsets[item] = { count, support: Math.round(support * 1000) / 1000 };
    }
  }

  const frequentItemsList = Object.keys(frequent1Itemsets);

  // 2. Count 2-item pairs (co-occurrences)
  const pairCounts = {};
  for (const basket of baskets) {
    const items = basket.items.filter((item) => frequent1Itemsets[item]);
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const itemA = items[i];
        const itemB = items[j];
        const pairKey = itemA < itemB ? `${itemA}__SPLIT__${itemB}` : `${itemB}__SPLIT__${itemA}`;
        pairCounts[pairKey] = (pairCounts[pairKey] || 0) + 1;
      }
    }
  }

  // 3. Generate association rules from frequent pairs
  const rules = [];

  for (const [pairKey, count] of Object.entries(pairCounts)) {
    const [itemA, itemB] = pairKey.split('__SPLIT__');
    const pairSupport = count / totalTransactions;

    if (pairSupport >= minSupport) {
      // Direction 1: itemA -> itemB
      const supportA = frequent1Itemsets[itemA].support;
      const supportB = frequent1Itemsets[itemB].support;

      const confidenceAtoB = count / frequent1Itemsets[itemA].count;
      const liftAtoB = supportB > 0 ? confidenceAtoB / supportB : 0;

      if (confidenceAtoB >= minConfidence && liftAtoB >= minLift) {
        rules.push({
          antecedent: [itemA],
          consequent: [itemB],
          support: Math.round(pairSupport * 1000) / 1000,
          confidence: Math.round(confidenceAtoB * 1000) / 1000,
          lift: Math.round(liftAtoB * 100) / 100,
          coOccurrences: count,
          recommendation: `Customers purchasing "${itemA}" frequently purchase "${itemB}". Consider bundling or placing them near each other in promotions.`,
          bundleOfferName: `${itemA} + ${itemB} Festival Combo`,
        });
      }

      // Direction 2: itemB -> itemA
      const confidenceBtoA = count / frequent1Itemsets[itemB].count;
      const liftBtoA = supportA > 0 ? confidenceBtoA / supportA : 0;

      if (confidenceBtoA >= minConfidence && liftBtoA >= minLift) {
        rules.push({
          antecedent: [itemB],
          consequent: [itemA],
          support: Math.round(pairSupport * 1000) / 1000,
          confidence: Math.round(confidenceBtoA * 1000) / 1000,
          lift: Math.round(liftBtoA * 100) / 100,
          coOccurrences: count,
          recommendation: `Customers purchasing "${itemB}" frequently purchase "${itemA}". Consider cross-selling "${itemA}" on "${itemB}" checkout.`,
          bundleOfferName: `${itemB} + ${itemA} Combo Deal`,
        });
      }
    }
  }

  // Sort rules by Lift descending, then Confidence descending
  rules.sort((a, b) => b.lift - a.lift || b.confidence - a.confidence);

  return {
    status: 'READY',
    totalTransactions,
    frequentItemsCount: frequentItemsList.length,
    frequentItemsets: Object.entries(frequent1Itemsets).map(([item, d]) => ({
      item,
      count: d.count,
      support: d.support,
    })),
    rulesCount: rules.length,
    rules,
    analyzedAt: new Date(),
  };
}

module.exports = {
  mineAssociationRules,
};
