const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Exclude temp directories created by @google-cloud/storage from file watching
const originalBlocklist = config.resolver.blockList || [];
config.resolver.blockList = [
  ...(Array.isArray(originalBlocklist) ? originalBlocklist : [originalBlocklist]),
  /node_modules\/\.pnpm\/.*_tmp_.*\/.*/,
  /node_modules\/teeny-request.*/,
];

module.exports = config;
