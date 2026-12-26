<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * Every image, script, stylesheet or font a page loads from this site must
 * exist in public/, so a page can never show a broken image or a missing file.
 */
class LocalAssetsTest extends TestCase
{
    public function test_every_local_asset_referenced_by_a_page_exists(): void
    {
        $missing = [];
        foreach (glob(public_path('*.html')) as $page) {
            $html = file_get_contents($page);
            preg_match_all('/\b(?:src|href)="(\/[^"#?]+\.(?:webp|png|jpe?g|svg|gif|ico|js|css|woff2?|mp3|pdf))(?:\?[^"]*)?"/i', $html, $matches);
            foreach (array_unique($matches[1]) as $path) {
                if (! is_file(public_path(ltrim($path, '/')))) {
                    $missing[] = basename($page).' -> '.$path;
                }
            }
        }
        $this->assertSame([], $missing, "Missing files:\n".implode("\n", $missing));
    }
}
