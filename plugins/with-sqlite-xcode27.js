// expo-sqlite 58 doesn't build on Xcode 27 as shipped: its own sqlite3.h gets mistaken for Apple's, and Swift's
// "explicit modules" can't compile it. Remove this once expo-sqlite builds without it (expo/expo#53481).
const { withPodfile } = require('expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

const FIX = `
    installer.pods_project.targets.select { |t| t.name == 'ExpoSQLite' }.each do |t|
      t.build_configurations.each { |c| c.build_settings['SWIFT_ENABLE_EXPLICIT_MODULES'] = 'NO' }
    end
    installer.aggregate_targets.map(&:user_project).compact.uniq.each do |project|
      project.native_targets.each { |t| t.build_configurations.each { |c| c.build_settings['SWIFT_ENABLE_EXPLICIT_MODULES'] = 'NO' } }
      project.save
    end
    umbrella = File.join(installer.sandbox.root.to_s, 'Target Support Files', 'ExpoSQLite', 'ExpoSQLite-umbrella.h')
    raise 'Top Set: ExpoSQLite umbrella header not found' unless File.exist?(umbrella)
    File.write(umbrella, File.read(umbrella).gsub('#import "sqlite3.h"', '#import <ExpoSQLite/sqlite3.h>'))
`.trim().replace(/^ {4}/gm, '    ');

module.exports = config => withPodfile(config, c => {
  const r = mergeContents({ tag: 'top-set-sqlite-xcode27', src: c.modResults.contents, newSrc: '    ' + FIX, anchor: /^  post_install do \|installer\|/m, offset: 1, comment: '    #' });
  if (!r.didMerge && !/top-set-sqlite-xcode27/.test(c.modResults.contents)) throw new Error('The Podfile changed shape, so the expo-sqlite fix could not be added.');
  c.modResults.contents = r.contents; return c;
});
