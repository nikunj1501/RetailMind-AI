const { extractCustomerRFM } = require('./dataPipeline');

/**
 * CUSTOMER SEGMENTATION ENGINE (RFM + K-MEANS CLUSTERING)
 * 
 * Features:
 * - Recency: Days since last order (lower is better)
 * - Frequency: Total order count (higher is better)
 * - Monetary: Total INR spent (higher is better)
 * 
 * Segments:
 * - VIP: High Monetary, High Frequency, Low Recency
 * - Loyal: High Frequency, Good Monetary, Recent purchases
 * - Regular: Moderate Frequency & Monetary
 * - New: Low Recency (recent first/second order)
 * - At Risk: High historical Monetary, but High Recency (hasn't purchased recently)
 * - Dormant: High Recency, Low Frequency
 */

/**
 * Standard K-Means Clustering implementation
 */
function kMeansClustering(dataPoints, k = 4, maxIterations = 30) {
  if (!dataPoints || dataPoints.length === 0) return [];
  if (dataPoints.length <= k) {
    return dataPoints.map((pt, idx) => ({ ...pt, cluster: idx }));
  }

  // 1. Min-Max normalization for fair distance weighting
  const mins = { r: Infinity, f: Infinity, m: Infinity };
  const maxs = { r: -Infinity, f: -Infinity, m: -Infinity };

  dataPoints.forEach((p) => {
    mins.r = Math.min(mins.r, p.recencyDays);
    maxs.r = Math.max(maxs.r, p.recencyDays);
    mins.f = Math.min(mins.f, p.frequency);
    maxs.f = Math.max(maxs.f, p.frequency);
    mins.m = Math.min(mins.m, p.monetary);
    maxs.m = Math.max(maxs.m, p.monetary);
  });

  const rangeR = maxs.r - mins.r || 1;
  const rangeF = maxs.f - mins.f || 1;
  const rangeM = maxs.m - mins.m || 1;

  const normalized = dataPoints.map((p) => ({
    raw: p,
    norm: [
      (p.recencyDays - mins.r) / rangeR,
      (p.frequency - mins.f) / rangeF,
      (p.monetary - mins.m) / rangeM,
    ],
  }));

  // 2. Initialize centroids using evenly spaced samples (deterministic)
  const step = Math.floor(normalized.length / k);
  let centroids = [];
  for (let i = 0; i < k; i++) {
    centroids.push([...normalized[Math.min(i * step, normalized.length - 1)].norm]);
  }

  let assignments = new Array(normalized.length).fill(0);

  // 3. Iterative clustering
  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false;

    // Assign to nearest centroid (Euclidean distance)
    for (let i = 0; i < normalized.length; i++) {
      const pt = normalized[i].norm;
      let bestDist = Infinity;
      let bestCluster = 0;

      for (let c = 0; c < k; c++) {
        const centroid = centroids[c];
        const dist = Math.sqrt(
          Math.pow(pt[0] - centroid[0], 2) +
          Math.pow(pt[1] - centroid[1], 2) +
          Math.pow(pt[2] - centroid[2], 2)
        );
        if (dist < bestDist) {
          bestDist = dist;
          bestCluster = c;
        }
      }

      if (assignments[i] !== bestCluster) {
        assignments[i] = bestCluster;
        changed = true;
      }
    }

    if (!changed) break;

    // Recalculate centroids
    const newCentroids = Array.from({ length: k }, () => [0, 0, 0]);
    const clusterSizes = new Array(k).fill(0);

    for (let i = 0; i < normalized.length; i++) {
      const c = assignments[i];
      newCentroids[c][0] += normalized[i].norm[0];
      newCentroids[c][1] += normalized[i].norm[1];
      newCentroids[c][2] += normalized[i].norm[2];
      clusterSizes[c]++;
    }

    for (let c = 0; c < k; c++) {
      if (clusterSizes[c] > 0) {
        centroids[c] = [
          newCentroids[c][0] / clusterSizes[c],
          newCentroids[c][1] / clusterSizes[c],
          newCentroids[c][2] / clusterSizes[c],
        ];
      }
    }
  }

  return normalized.map((item, idx) => ({
    ...item.raw,
    cluster: assignments[idx],
  }));
}

/**
 * Assign business segment label based on RFM score and cluster profile
 */
function classifyRFMSegment(r, f, m, avgM) {
  // r in days, f in order count, m in total spent
  if (m >= 15000 && f >= 2 && r <= 45) return 'VIP';
  if (f >= 3 && r <= 60) return 'Loyal';
  if (r <= 21 && f <= 2) return 'New';
  if (m >= 8000 && r > 45) return 'At Risk';
  if (r > 60) return 'Dormant';
  return 'Regular';
}

/**
 * Run complete Customer RFM Segmentation Analysis
 */
async function performCustomerSegmentation() {
  const rfmRecords = await extractCustomerRFM();

  if (rfmRecords.length === 0) {
    return {
      status: 'INSUFFICIENT_DATA',
      message: 'No purchase history found for registered customers.',
      customersCount: 0,
      segments: {},
      customers: [],
    };
  }

  // Determine K based on sample size
  const k = Math.min(4, Math.max(2, Math.floor(rfmRecords.length / 2)));
  const clustered = kMeansClustering(rfmRecords, k);

  const avgMonetary = rfmRecords.reduce((acc, c) => acc + c.monetary, 0) / rfmRecords.length;

  const enrichedCustomers = clustered.map((cust) => {
    const segment = classifyRFMSegment(cust.recencyDays, cust.frequency, cust.monetary, avgMonetary);
    
    // RFM Score (1-5 for each metric)
    const rScore = cust.recencyDays <= 15 ? 5 : cust.recencyDays <= 30 ? 4 : cust.recencyDays <= 60 ? 3 : cust.recencyDays <= 90 ? 2 : 1;
    const fScore = cust.frequency >= 6 ? 5 : cust.frequency >= 4 ? 4 : cust.frequency >= 2 ? 3 : cust.frequency >= 1 ? 2 : 1;
    const mScore = cust.monetary >= 25000 ? 5 : cust.monetary >= 10000 ? 4 : cust.monetary >= 4000 ? 3 : cust.monetary >= 1000 ? 2 : 1;
    const rfmScore = `${rScore}${fScore}${mScore}`;

    return {
      ...cust,
      segment,
      rfmScore,
      scores: { R: rScore, F: fScore, M: mScore },
      calculatedAt: new Date(),
    };
  });

  // Aggregate segments
  const segmentStats = {};
  enrichedCustomers.forEach((c) => {
    if (!segmentStats[c.segment]) {
      segmentStats[c.segment] = {
        count: 0,
        totalRevenue: 0,
        avgRecency: 0,
        avgFrequency: 0,
        customers: [],
      };
    }
    const s = segmentStats[c.segment];
    s.count++;
    s.totalRevenue += c.monetary;
    s.avgRecency += c.recencyDays;
    s.avgFrequency += c.frequency;
    s.customers.push({
      customerId: c.customerId,
      name: c.name,
      phone: c.phone,
      monetary: c.monetary,
      rfmScore: c.rfmScore,
    });
  });

  for (const s of Object.values(segmentStats)) {
    if (s.count > 0) {
      s.avgRecency = Math.round(s.avgRecency / s.count);
      s.avgFrequency = Math.round((s.avgFrequency / s.count) * 10) / 10;
    }
  }

  return {
    status: 'READY',
    customersCount: enrichedCustomers.length,
    clustersUsed: k,
    segments: segmentStats,
    customers: enrichedCustomers,
    calculatedAt: new Date(),
  };
}

module.exports = {
  performCustomerSegmentation,
  kMeansClustering,
};
