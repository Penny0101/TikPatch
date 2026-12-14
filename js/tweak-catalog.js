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
      "id": "config",
      "name": "設定・実験・リソース更新"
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
    },
    {
      "id": "init",
      "name": "初期化停止（未確認候補）"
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
      "blockHostPaths": [
        {
          "host": "log.tiktokv.com",
          "pathNotContains": "device_register"
        }
      ],
      "blockHosts": [
        "rtlog.tiktokv.com"
      ],
      "cat": "log",
      "danger": "medium",
      "desc": "ログ送信先ホストごと止める。端末登録も同ホストのため注意",
      "evidence": "log.tiktokv.com 6件、rtlog.tiktokv.com 1件。device_registerもlog.tiktokv.com（実機確認）",
      "id": "log_host",
      "name": "ログホスト（log.tiktokv.com / rtlog）",
      "presets": [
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
        "ads.tiktok.com"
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
        "/api/ad/splash"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "スプラッシュ広告の取得を止める",
      "evidence": "/api/ad/splash/ 実在",
      "id": "ads_splash",
      "name": "起動時広告（/api/ad/splash）",
      "presets": [
        "max"
      ]
    },
    {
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
        "/service/2/abtest_config"
      ],
      "cat": "config",
      "danger": "medium",
      "desc": "実験設定の取得を止める。機能フラグが既定値になる可能性",
      "evidence": "stringsに1件。影響は未確認",
      "id": "cfg_abtest",
      "name": "ABテスト設定（/service/2/abtest_config）",
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "blockPaths": [
        "/service/settings"
      ],
      "cat": "config",
      "danger": "high",
      "desc": "設定取得を止める。影響範囲不明",
      "evidence": "/service/settings/v2・v3 実在。影響は未確認",
      "id": "cfg_settings",
      "name": "アプリ設定取得（/service/settings）",
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "blockHosts": [
        "libra-sg.tiktokv.com",
        "configure-platform.byteintl.com"
      ],
      "cat": "config",
      "danger": "medium",
      "desc": "実験・設定基盤と推定されるホストを止める",
      "evidence": "libra-sg.tiktokv.com 2件、configure-platform.byteintl.com 1件。用途は推定",
      "id": "cfg_libra",
      "name": "Libra/設定基盤ホスト",
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "blockHostContains": [
        "gecko-source",
        "geckocdn"
      ],
      "blockHosts": [
        "gecko-sg.tiktokv.com"
      ],
      "cat": "config",
      "danger": "medium",
      "desc": "画面リソースの差分更新を止める。一部画面が古くなる可能性",
      "evidence": "gecko-sg.tiktokv.com 1件、gecko CDN群多数",
      "id": "cfg_gecko",
      "name": "Geckoリソース更新",
      "presets": [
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
      "blockPaths": [
        "/service/1/update_token"
      ],
      "cat": "push",
      "danger": "medium",
      "desc": "プッシュ通知が届かなくなる",
      "evidence": "/service/1/update_token/ 実在。用途は推定",
      "id": "push_token",
      "name": "プッシュトークン登録（update_token）",
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "blockHosts": [
        "oec-api.tiktokv.com"
      ],
      "blockPaths": [
        "/api/shop/"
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
      "blockHostContains": [
        "effectcdn"
      ],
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
        "search.tiktokv.com"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "検索が壊れる可能性",
      "evidence": "search.tiktokv.com 1件",
      "id": "feat_search",
      "name": "検索ホスト（search.tiktokv.com）",
      "presets": [
        "max"
      ],
      "unverified": true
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
      "blockHosts": [
        "scc.tiktokv.com",
        "xdevice-api.tiktokv.com",
        "sami.tiktokv.com",
        "sami-va.tiktokv.com",
        "sami-sg.tiktokv.com"
      ],
      "cat": "feature",
      "danger": "high",
      "desc": "用途不明。止めると何が壊れるか未確認",
      "evidence": "scc.tiktokv.com 5件、xdevice-api 3件、sami系 4件。用途未特定",
      "id": "feat_unknown",
      "name": "用途未特定ホスト（scc/xdevice/sami）",
      "presets": [],
      "unverified": true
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
    },
    {
      "cat": "preload",
      "danger": "medium",
      "desc": "基盤を止めるため影響範囲が広い可能性",
      "evidence": "クラス名strings実在。役割は推定・未確認",
      "id": "pre_bd",
      "name": "汎用先読み基盤停止（BDPreloadManager）",
      "noop": [
        {
          "classes": [
            "BDPreloadManager"
          ],
          "selectors": [
            "preload",
            "startPreload",
            "prefetch"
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
      "danger": "high",
      "desc": "おすすめ視聴の滑らかさに直結。止めると読み込み待ちが増える",
      "evidence": "AWEFeedPreloadManagerクラス名実在。未確認",
      "id": "pre_feed",
      "name": "フィード先読み停止",
      "noop": [
        {
          "classes": [
            "AWEFeedPreloadManager",
            "AWEFollowingFeedPreloadManager"
          ],
          "selectors": [
            "preload",
            "startPreload",
            "prefetch",
            "preloadNextCellIfNeeded"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "init",
      "danger": "medium",
      "desc": "リソース更新基盤の初期化を止める候補",
      "evidence": "GeckoManagerクラス名strings実在（3件）。セレクタ未確認",
      "id": "init_gecko",
      "name": "Gecko初期化停止",
      "noop": [
        {
          "classes": [
            "GeckoManager"
          ],
          "selectors": [
            "start",
            "setup",
            "startWithConfig:",
            "setupWithConfig:"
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
