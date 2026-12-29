// Test the shipped frontend operations against a disposable directory installation.
import { readinessQuery, uriQuery, menuQuery, postsQuery, previewQuery, sitemapQueries } from '../src/lib/operations.mjs';

const install = slug => ({
  step: 'installPlugin',
  pluginData: {resource:'url', url:'https://downloads.wordpress.org/plugin/' + slug + '.zip'},
  options: {activate:true}
});
const php = code => ({step:'runPHP', code:"<?php require '/wordpress/wp-load.php'; wp_set_current_user(0); try { (static function () {\n" + code + "\n})(); } catch (Throwable $e) { echo $e->getMessage(); exit(1); }"});
const read = query => `
$query = '${query}';
foreach (['post','page'] as $type) {
    $id = get_option("migration_$type");
    $result = graphql(['query'=>$query, 'variables'=>['uri'=>"/migration-$type/", 'after'=>null, 'first'=>10]]);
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
    $home = wp_insert_post(['post_type'=>'page', 'post_title'=>'Home fixture', 'post_status'=>'publish']);
    update_option('page_on_front', $home);
    update_option('show_on_front', 'page');
    update_post_meta($home, 'rank_math_title', 'Directory home');
    flush_rewrite_rules(false);
  `),
  ...[readinessQuery, uriQuery].map(query => php(read(query) + `
      if (($node['__typename'] ?? '') !== ucfirst($type) || $node['status'] !== 'publish' ||
          $node['isRestricted'] !== false || $node['hasPassword'] !== false ||
          $node['databaseId'] !== (int)$id || ($seo['postId'] ?? null) !== (int)$id ||
          $seo['canonical'] !== "https://example.com/migration-$type/" ||
          $seo['title'] !== "Directory $type" || empty($seo['robots']['robots'])) {
          throw new RuntimeException('Public directory contract failed: '.json_encode([$type,$id,$node['databaseId'] ?? null,$seo['postId'] ?? null,$seo['title'] ?? null,$seo['canonical'] ?? null]));
      }
  }`)),
  php(`
    register_nav_menus(['primary'=>'Primary']);
    $run = static function ($query,$variables) {
      $result = graphql(['query'=>$query, 'variables'=>$variables]);
      if (!empty($result['errors'])) throw new RuntimeException(json_encode($result['errors']));
      return $result['data'];
    };
    foreach (['${readinessQuery}', '${uriQuery}'] as $operation) {
      $home = $run($operation, ['uri'=>'/','first'=>10,'after'=>null])['nodeByUri'];
      if (($home['headlessSeo']['postId'] ?? null) !== (int)get_option('page_on_front') ||
          $home['headlessSeo']['title'] !== 'Directory home' ||
          $home['headlessSeo']['canonical'] !== 'https://example.com/') {
        throw new RuntimeException('Static front page SEO failed: '.json_encode($home['headlessSeo'] ?? null));
      }
    }
    $run('${menuQuery}', ['location'=>'PRIMARY']);
    $run('${postsQuery}', ['first'=>10,'after'=>null]);
    foreach (['posts'=>'${sitemapQueries.posts}', 'pages'=>'${sitemapQueries.pages}'] as $field=>$document) {
      $nodes = $run($document, ['after'=>null])[$field]['nodes'];
      $id = (int)get_option('migration_'.rtrim($field,'s'));
      $found = false;
      foreach ($nodes as $node) {
        if ($node['databaseId'] === $id && ($node['headlessSeo']['postId'] ?? null) === $id) $found = true;
      }
      if (!$found) throw new RuntimeException('Sitemap identity failed for '.$field);
    }
    wp_set_current_user(1);
    $draft = wp_insert_post(['post_type'=>'post','post_title'=>'Draft fixture','post_status'=>'draft']);
    $preview = $run('${previewQuery}', ['id'=>(string)$draft]);
    if (empty($preview['contentNode']) || isset($preview['contentNode']['headlessSeo'])) {
      throw new RuntimeException('Preview must load separately from public SEO');
    }
  `),
  php(`
    wp_update_post(['ID'=>get_option('migration_post'), 'post_status'=>'private']);
    wp_update_post(['ID'=>get_option('migration_page'), 'post_password'=>'fixture-only']);
  `),
  ...[readinessQuery, uriQuery].map(query => php(read(query) + `
      if ($seo !== null) throw new RuntimeException('Withdrawn content exposed SEO');
  }
  echo 'Public Post and Page directory checks and SEO withdrawal passed';`))
];

console.log(JSON.stringify({preferredVersions:{php:'8.3',wp:'6.8.3'},steps}));
