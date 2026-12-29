// Generate a separate disposable CMS. Never activate the legacy and directory bridges together.
import { query } from './check-directory.mjs';

const install = slug => ({
  step: 'installPlugin',
  pluginData: {resource:'url', url:'https://downloads.wordpress.org/plugin/' + slug + '.zip'},
  options: {activate:true}
});
const php = code => ({step:'runPHP', code:"<?php require '/wordpress/wp-load.php'; wp_set_current_user(0); try { (static function () {\n" + code + "\n})(); } catch (Throwable $e) { echo $e->getMessage(); exit(1); }"});
const read = `
$query = '${query}';
foreach (['post','page'] as $type) {
    $id = get_option("migration_$type");
    $result = graphql(['query'=>$query, 'variables'=>['uri'=>"/migration-$type/"]]);
    if (!empty($result['errors'])) throw new RuntimeException(json_encode($result['errors']));
    $node = $result['data']['nodeByUri'] ?? null;
    $seo = $node['headlessSeo'] ?? null;
`;

const steps = [
  install('wp-graphql.2.23.1'),
  install('seo-by-rank-math.1.0.280'),
  {step:'setSiteOptions', options:{
    permalink_structure:'/%postname%/', blog_public:1,
    rank_math_registration_skip:true, rank_math_wizard_completed:true,
    rank_math_modules:['rich-snippet','sitemap'],
    'rank-math-options-general':{headless_support:'on'},
    headless_bridge_settings:{
      frontend_origin:'https://example.com', public_post_types:['post','page'],
      graphql:true, seo:true, metadata:false
    }
  }},
  install('readyspace-headless-seo-bridge-for-rank-math.0.4.0'),
  php(`
    foreach (['post','page'] as $type) {
        $id = wp_insert_post(['post_type'=>$type, 'post_name'=>"migration-$type",
          'post_title'=>"Fixture $type", 'post_status'=>'publish', 'post_content'=>'Fixture body']);
        if (!$id) throw new RuntimeException('Fixture creation failed');
        update_option("migration_$type", $id);
        update_post_meta($id, 'rank_math_title', "Directory $type");
    }
    flush_rewrite_rules(false);
  `),
  php(read + `
      if (($node['__typename'] ?? '') !== ucfirst($type) || $node['status'] !== 'publish' ||
          $node['isRestricted'] !== false || $node['hasPassword'] !== false ||
          $node['databaseId'] !== (int)$id || ($seo['postId'] ?? null) !== (int)$id ||
          $seo['canonical'] !== "https://example.com/migration-$type/" ||
          $seo['title'] !== "Directory $type" || empty($seo['robots']['robots'])) {
          throw new RuntimeException('Public directory contract failed: '.json_encode([$type,$id,$node['databaseId'] ?? null,$seo['postId'] ?? null,$seo['title'] ?? null,$seo['canonical'] ?? null]));
      }
  }`),
  php(`
    wp_update_post(['ID'=>get_option('migration_post'), 'post_status'=>'private']);
    wp_update_post(['ID'=>get_option('migration_page'), 'post_password'=>'fixture-only']);
  `),
  php(read + `
      if ($seo !== null) throw new RuntimeException('Withdrawn content exposed SEO');
  }
  echo 'Public Post and Page directory checks and SEO withdrawal passed';`)
];

console.log(JSON.stringify({preferredVersions:{php:'8.3',wp:'6.8.3'},steps}));
