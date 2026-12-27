// Adds the signing team that install.command remembers on this Mac, so it never has to be picked twice.
module.exports = ({ config }) => (process.env.TOPSET_TEAM ? { ...config, ios: { ...config.ios, appleTeamId: process.env.TOPSET_TEAM } } : config);
