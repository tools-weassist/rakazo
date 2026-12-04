// Import-cycle gate (register B13). Prior-art: dependency-cruiser, config copied from mkb-agentops -> the repo needs its own config file; existing violations live in .dependency-cruiser-known-violations.json.
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    enhancedResolveOptions: { exportsFields: ["exports"], conditionNames: ["import", "require", "node", "default"], mainFields: ["module", "main"] },
    exclude: { path: "(^|/)(node_modules|dist|build|\\.turbo|coverage)/" },
  },
};
