<?php
namespace NextSafar\Taxonomies;
class TrainRoute {
    public static function register() {
        register_taxonomy('train_route', 'train', [
            'labels'=>['name'=>'مسیر/منطقه قطار','singular_name'=>'مسیر','menu_name'=>'مسیر قطار','all_items'=>'همه مسیرها','add_new_item'=>'افزودن مسیر'],
            'public'=>true,'hierarchical'=>false,'show_ui'=>true,'show_in_rest'=>true,'show_admin_column'=>true,
            'rewrite'=>['slug'=>'train-route','with_front'=>false],
        ]);
        foreach (['داخلی','بین‌المللی'] as $t)
            if (!term_exists($t,'train_route')) wp_insert_term($t,'train_route');
    }
}
