const state = {
  alternatives: [
    { id: "A1", name: "Economy Tier", description: "Price below market average" },
    { id: "A2", name: "Competitive Tier", description: "Price at market average" },
    { id: "A3", name: "Premium Tier", description: "Price above market average" }
  ],
  criteria: [
    { id: "C1", name: "Profit Margin", type: "benefit" },
    { id: "C2", name: "Price Competitiveness", type: "benefit" },
    { id: "C3", name: "Sales Volume Potential", type: "benefit" },
    { id: "C4", name: "Production Cost Viability", type: "benefit" },
    { id: "C5", name: "Financial Risk", type: "cost" }
  ],
  decisionMakers: [
    { id: "DM1", name: "Marketing Division", role: "Marketing" },
    { id: "DM2", name: "Finance Division", role: "Finance" },
    { id: "DM3", name: "C-Level Executive", role: "C-Level" }
  ],
  scores: {
    DM1: [[6,8,9,5,3],[7,7,7,7,5],[9,5,4,8,8]],
    DM2: [[5,7,8,4,2],[7,6,7,8,5],[9,4,4,9,9]],
    DM3: [[6,7,8,6,3],[8,7,7,7,4],[9,5,5,8,7]]
  },
  weights: {
    DM1: [0.15,0.30,0.30,0.15,0.10],
    DM2: [0.35,0.15,0.15,0.25,0.10],
    DM3: [0.25,0.20,0.20,0.20,0.15]
  },
  scoreOverrides: {},
  costData: { unitCost: 80000, fixedCostMonthly: 25000000, minVolumeEst: 500, targetMargins: [0.20, 0.35, 0.55] },
  demandData: { elasticity: -1.5, referencePrice: 120000, referenceVolume: 600 },
  optimizationWeights: { profitWeight: 0.5, revenueWeight: 0.5, goal: "maximize_profit" },
  competitors: []
};

async function test() {
  // Use the user's existing project ID
  const projectId = "81d0941d-1363-446c-9020-f048dfe33a1d";

  const res = await fetch('http://localhost:3001/api/project/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, state })
  });
  const data = await res.json();
  
  if (data.error) {
    console.error('ERROR:', data.error);
  } else {
    console.log('SUCCESS! gdssResult:', JSON.stringify(data.result?.gdssResult ? 'EXISTS' : 'NULL'));
    if (data.result?.gdssResult) {
      console.log('Rankings:', data.result.gdssResult.bordaResult.finalRankings);
      console.log('Total Borda:', data.result.gdssResult.bordaResult.totalBorda);
    }
  }
}

test();
