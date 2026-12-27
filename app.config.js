// TOPSET_TEAM: the signing team that install.command remembers on this Mac, so it never has to be picked twice.
// TOPSET_WEB: the folder the computer version lives in on GitHub Pages.
module.exports = ({ config }) => ({
  ...config,
  ...(process.env.TOPSET_TEAM && { ios: { ...config.ios, appleTeamId: process.env.TOPSET_TEAM } }),
  ...(process.env.TOPSET_WEB && { experiments: { ...config.experiments, baseUrl: process.env.TOPSET_WEB } }),
});
