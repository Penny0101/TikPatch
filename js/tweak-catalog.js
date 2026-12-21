"use strict";
/* TikTokLiteTweak catalog: block/noop candidates (TikTok 48.1.0 strings analysis) */
const TWEAK_CATALOG = {
  "categories": [
    {
      "id": "log",
      "name": "ログ・計測通信"
    },
    {
      "id": "ads",
      "name": "広告・計測SDK"
    },
    {
      "id": "push",
      "name": "プッシュ・通知"
    },
    {
      "id": "feature",
      "name": "不要機能の通信"
    },
    {
      "id": "preload",
      "name": "プリロード停止（未確認候補）"
    }
  ],
  "items": [
    {
      "blockPaths": [
        "/service/2/app_log",
        "/service/2/app_log_monitor",
        "/service/2/app_log_exception"
      ],
      "cat": "log",
      "danger": "low",
      "desc": "行動ログの送信を止める",
      "evidence": "stringsに /service/2/app_log 8件",
      "id": "log_applog_path",
      "name": "AppLog送信（/service/2/app_log）",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockHosts": [
        "analytics.tiktok.com",
        "app-analytics-services.com",
        "app-analytics-services-att.com",
        "www.google-analytics.com"
      ],
      "cat": "log",
      "danger": "low",
      "desc": "計測送信を止める",
      "evidence": "analytics.tiktok.com 3件、app-analytics-services系 8件、google-analytics 4件",
      "id": "log_analytics",
      "name": "Analytics（analytics.tiktok.com等）",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/service/2/log_settings"
      ],
      "cat": "log",
      "danger": "low",
      "desc": "ログ設定の取得を止める",
      "evidence": "stringsに実在",
      "id": "log_settings",
      "name": "ログ設定取得（/service/2/log_settings）",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockHosts": [
        "mon.isnssdk.com",
        "mon.tiktokv.com",
        "mon-va.tiktokv.com"
      ],
      "blockPaths": [
        "/monitor/collect",
        "/monitor/appmonitor",
        "/collect_with_multiple_header"
      ],
      "cat": "log",
      "danger": "low",
      "desc": "クラッシュ・性能等の計測送信を止める。設定配信（gecko）は止めない",
      "evidence": "実機解析で mon系ホストから /monitor/collect 送信を確認。stringsにも実在",
      "id": "log_monitor",
      "name": "計測送信（monitor/collect）",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "cat": "log",
      "danger": "medium",
      "desc": "IP直打ちの /q（HTTPDNSの名前解決と推定）を止め、通常のDNSに任せる。接続が遅くなる可能性",
      "evidence": "実機解析でIP直打ち /q が31回。stringsに https://%@/q?host=%@ 実在",
      "id": "net_httpdns",
      "name": "HTTPDNS（IP直打ち/q）",
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "blockHosts": [
        "ads.tiktok.com",
        "ad-instantpage-sg.tiktokv.com"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "広告関連通信を止める",
      "evidence": "ads.tiktok.com 12件",
      "id": "ads_host",
      "name": "広告ホスト（ads.tiktok.com）",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/api/ad/splash",
        "/api/ad/v1/splash"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "スプラッシュ広告の取得を止める",
      "evidence": "/api/ad/splash/ と /api/ad/v1/splash/stock/ 実在",
      "id": "ads_splash",
      "name": "起動時広告（/api/ad/splash）",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHostContains": [
        "app-ads-services",
        "googleadservices"
      ],
      "blockHosts": [
        "www.googleadservices.com",
        "www.app-ads-services.com",
        "odm.app-ads-services.com",
        "api-adservices.apple.com",
        "ugattribution-sg.tiktokv.com"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "Google/Apple広告計測・流入計測を止める",
      "evidence": "googleadservices 2件、app-ads-services系 4件、api-adservices.apple.com 1件、ugattribution 1件",
      "id": "ads_sdk",
      "name": "外部広告計測SDK",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/tiktok/v1/ad/candidate/",
        "/tiktok/v1/ad/incentive/",
        "/tiktok/v1/ad/long_video/mid_roll/",
        "/tiktok/v1/ad/live/component/detail/",
        "/tiktok/v1/ad/brand_zone/",
        "/tiktok/v1/ad/profile_page/",
        "/tiktok/v1/skylight/ad",
        "/tiktok/ug/landing/ads/",
        "/tiktok/minis/adplacement/",
        "/api/ad/v1/search/card/query",
        "/api/ad/v1/landingpage/"
      ],
      "cat": "ads",
      "danger": "medium",
      "desc": "広告候補・インセンティブ・中間広告等の取得を止める。フィード自体は止めない",
      "evidence": "48.1.0 stringsに各パス実在。フィード内広告が別取得かは実機未確認",
      "id": "ads_paths",
      "name": "広告取得・表示系パス",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHostContains": [
        "pangle-ads",
        "doubleclick",
        "adnxs"
      ],
      "blockHosts": [
        "pangle-ads.com",
        "www.doubleclick.net",
        "doubleclick.net",
        "adnxs.com",
        "adnxs-simple.com",
        "singular.net",
        "kochava.com",
        "tenjin.io",
        "inmobi.com"
      ],
      "blockPaths": [
        "/anchor/ads/event/report/",
        "/partnership/click_attribution_report/",
        "/sub/leads/event/report/",
        "/api/ad/v1/data_interact",
        "/api/ad/v1/iab/ccl_report",
        "/api/ad/v1/iab/cf_report",
        "/tiktok/v1/ad/incentive/action/report/"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "広告の表示・クリック計測と外部計測SDK送信を止める",
      "evidence": "48.1.0 stringsに各パス・ホスト実在",
      "id": "ads_measure",
      "name": "広告計測・レポート送信",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/service/1/app_notice_status"
      ],
      "cat": "push",
      "danger": "medium",
      "desc": "通知関連の取得を止める",
      "evidence": "/service/1/app_notice_status/ 実在",
      "id": "push_notice",
      "name": "通知ステータス取得（app_notice_status）",
      "presets": [
        "max"
      ]
    },
    {
      "blockHostContains": [
        "tiktokglobalshop",
        "shop.tiktok"
      ],
      "blockHosts": [
        "oec-api.tiktokv.com",
        "shop.tiktok.com"
      ],
      "blockPaths": [
        "/api/shop",
        "/api/v1/shop",
        "/api/v2/shop",
        "/api/v1/mall",
        "/api/v2/mall",
        "/api/v1/shop_tab",
        "/api/v1/oec",
        "/aweme/v1/oec",
        "/api/ad/acshop",
        "/api/oec/",
        "mall/homepage",
        "shop_tab/landing"
      ],
      "cat": "feature",
      "danger": "low",
      "desc": "TikTok Shop関連を止める",
      "evidence": "oec-api.tiktokv.com 8件、/api/shop/ 15件",
      "id": "feat_shop",
      "name": "ショップ通信",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHostContains": [
        "pipo-wallet"
      ],
      "blockPaths": [
        "/api/money/"
      ],
      "cat": "feature",
      "danger": "low",
      "desc": "残高・決済関連を止める",
      "evidence": "pipo-wallet.tiktokv.eu 2件、/api/money/ 系実在",
      "id": "feat_wallet",
      "name": "ウォレット・決済通信",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/api/app/effect_meta",
        "/api/effect/"
      ],
      "cat": "feature",
      "danger": "low",
      "desc": "撮影エフェクトの取得を止める。視聴には不要",
      "evidence": "effectcdnホスト群 66件、/api/app/effect_meta 実在",
      "id": "feat_effect",
      "name": "エフェクト配信",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHosts": [
        "tako.tiktokv.com",
        "speech.tiktokv.com"
      ],
      "cat": "feature",
      "danger": "low",
      "desc": "AI機能と音声認識の通信を止める",
      "evidence": "tako.tiktokv.com 3件、speech.tiktokv.com 2件",
      "id": "feat_tako",
      "name": "Tako（AI）・音声認識",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHostContains": [
        "imapi-"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "ダイレクトメッセージが使えなくなる",
      "evidence": "imapi-16.tiktokv.com 1件",
      "id": "feat_im",
      "name": "DM通信（imapi）",
      "presets": [
        "max"
      ]
    },
    {
      "blockHosts": [
        "inapp.tiktokv.com"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "外部リンク・キャンペーン画面に影響する可能性",
      "evidence": "inapp.tiktokv.com 68件",
      "id": "feat_inapp",
      "name": "アプリ内Web（inapp.tiktokv.com）",
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "blockPaths": [
        "/tiktok/feed/nearby",
        "/tiktok/nearby/",
        "/aweme/v1/hot/local/list",
        "/aweme/v1/nearby",
        "/tiktok/v1/nearby"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "地域タブ（県名など）のnearby feed・地域一覧を止める。おすすめは残す",
      "evidence": "stringsに /tiktok/feed/nearby/ 等実在",
      "id": "feat_nearby",
      "name": "地域タブ（県名など）通信",
      "presets": [
        "max"
      ]
    },
    {
      "blockPaths": [
        "mini_drama",
        "/paidcontent/drama/",
        "/aweme/v1/search/drama/"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "ミニドラマ（paid_content/mini_drama系）の通信を止める",
      "evidence": "stringsに mini_drama 系パス実在",
      "id": "feat_drama",
      "name": "ミニドラマ通信",
      "presets": [
        "max"
      ]
    },
    {
      "blockPaths": [
        "/aweme/v1/discover",
        "/aweme/v2/discover",
        "/discover/trending",
        "/search/trending",
        "/aweme/v1/search/asset_trending_list",
        "/aweme/v1/hot/",
        "/tiktok/discover"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "トレンド（発見タブ一覧）の取得を止める。検索自体は残す",
      "evidence": "stringsに discover/hot/search 系パス実在",
      "id": "feat_trend",
      "name": "トレンド（発見タブ一覧）通信",
      "presets": [
        "max"
      ]
    },
    {
      "cat": "preload",
      "danger": "low",
      "desc": "AWEWebViewPreloadManager等の先読みを止める候補",
      "evidence": "クラス名strings実在。セレクタ・実在は未確認",
      "id": "pre_webview",
      "name": "WebView先読み停止",
      "noop": [
        {
          "classes": [
            "AWEWebViewPreloadManager",
            "AWEWebViewPrefetchManager",
            "BDWebViewPreloadManager"
          ],
          "selectors": [
            "preload",
            "startPreload",
            "prefetch",
            "preload:completion:"
          ]
        }
      ],
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "cat": "preload",
      "danger": "low",
      "desc": "広告カード等の先読みを止める候補",
      "evidence": "AWEAdCardPreloadManager等クラス名strings実在。未確認",
      "id": "pre_ad",
      "name": "広告先読み停止",
      "noop": [
        {
          "classes": [
            "AWEAdCardPreloadManager",
            "AWEAdLynxGurdPreloadManager"
          ],
          "selectors": [
            "preload",
            "startPreload",
            "prefetch",
            "preload:completion:"
          ]
        }
      ],
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "cat": "preload",
      "danger": "low",
      "desc": "視聴に不要な先読みを止める候補",
      "evidence": "AWEMusicPreloader、ACCShootWidgetPreloader、AWEStoragePreloader クラス名実在。未確認",
      "id": "pre_misc",
      "name": "音楽・撮影・ストレージ先読み停止",
      "noop": [
        {
          "classes": [
            "AWEMusicPreloader",
            "ACCShootWidgetPreloader",
            "AWEStoragePreloader"
          ],
          "selectors": [
            "preload",
            "startPreload",
            "prefetch",
            "preload:completion:"
          ]
        }
      ],
      "presets": [
        "max"
      ],
      "unverified": true
    }
  ],
  "neverBlock": {
    "hosts": [
      "ibyteimg.com",
      "byteimg.com",
      "tiktokcdn.com",
      "tiktokcdn-us.com",
      "api.tiktokv.com",
      "webcast.tiktokv.com",
      "webcast-va.tiktokv.com",
      "webcast-useast1a.tiktokv.com",
      "webcast-mp-sg.tiktokv.com"
    ],
    "note": "おすすめ・ライブ・プロフィールに必要なため対象外（dylib側でも保護）",
    "paths": [
      "/aweme/v2/feed",
      "/service/2/device_register",
      "/service/2/dsign"
    ]
  },
  "note": "TikTok 48.1.0 strings解析に基づく候補。danger: low/medium/high。presets: safe=安全軽量, focus=おすすめ視聴特化, max=最大軽量・実験的。unverified=trueは実機未確認。",
  "version": 1
};
