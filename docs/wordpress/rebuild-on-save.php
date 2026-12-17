<?php
/**
 * Plugin Name: James Winfield — rebuild site on save
 * Description: Starts a Cloudflare rebuild of jameswinfield.co.uk when a post or page is
 *              published, edited, unpublished or trashed. The site is static, so this is how new
 *              content goes live. A rebuild takes a couple of minutes.
 *
 * Install: save this file as wp-content/mu-plugins/jw-rebuild.php (create the mu-plugins folder if
 * it doesn't exist). Must-use plugins load automatically; there is nothing to activate.
 *
 * Then add the Deploy Hook URL to wp-config.php, above the "That's all, stop editing!" line. Create
 * it in Cloudflare: Workers & Pages → jameswinfield-blog → Settings → Builds → Deploy Hooks, for the
 * main branch. Treat the URL like a password: anyone who has it can start builds.
 *   define( 'JW_DEPLOY_HOOK_URL', 'https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/…' );
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action(
	'transition_post_status',
	function ( $new_status, $old_status, $post ) {
		if ( ! in_array( $post->post_type, array( 'post', 'page' ), true ) || ! defined( 'JW_DEPLOY_HOOK_URL' ) ) {
			return;
		}
		// Only content that is, or was, public changes what visitors see.
		if ( 'publish' !== $new_status && 'publish' !== $old_status ) {
			return;
		}
		if ( wp_is_post_revision( $post ) || wp_is_post_autosave( $post ) ) {
			return;
		}

		// If a build is already queued, Cloudflare reuses it instead of starting another.
		wp_remote_post(
			JW_DEPLOY_HOOK_URL,
			array(
				'blocking' => false,
				'timeout'  => 5,
			)
		);
	},
	10,
	3
);
