<?php

namespace Tests\Feature;

use Tests\TestCase;

/** The two URLs to check first after any deploy. */
class SiteHealthTest extends TestCase
{
    public function test_home_page_is_served_at_root(): void
    {
        $response = $this->get('/')->assertOk();

        $html = file_get_contents($response->baseResponse->getFile()->getPathname());
        $this->assertStringContainsString('<title>Gun Pay Tech – Home</title>', $html);
    }

    public function test_health_check_responds(): void
    {
        $this->get('/up')->assertOk();
    }
}
