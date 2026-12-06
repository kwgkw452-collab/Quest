# MASTER_MANIFEST — V1

唯一の現行構成記録。実装契約と併用し、過去会話から推測しない。未確定項目を完成扱いしない。PMのみ更新。作業別許可範囲を明示するまで変更禁止。

```json
{
  "version": "1.0",
  "date": "2026-12-06",
  "status": "CANDIDATE_NOT_RELEASED",
  "contract": {
    "commit": "7a8e4f903053c51185cc7275942aeab371cc4bc5",
    "path": "docs/STORY_IMPLEMENTATION_CONTRACT.md"
  },
  "engine": {
    "version": "V2",
    "snapshot": "03b1f23f0f3cceb24a6fd15478a859e7e559a5c8",
    "branch": "master-v2-20261206-03b1f23",
    "root": "prototype/common-engine-v2-audiofree/",
    "lock": [
      {
        "path": ".github/engine-lock/certified.json",
        "blob": "246c4b347335aade29695be79f96623c2df5fe75"
      }
    ],
    "percentageChange": "PENDING",
    "normalPercent": 15,
    "expandedFraction": "140/720",
    "graphicScaling": "single stage; no separate backdrop shrink"
  },
  "picoSupport": {
    "version": "V2",
    "snapshot": "03b1f23f0f3cceb24a6fd15478a859e7e559a5c8",
    "files": [
      {
        "path": "prototype/common-engine-v2-audiofree/unified.js",
        "blob": "9c36ff5514039a6f32b5e2925627d65f60499351"
      },
      {
        "path": "prototype/common-engine-v2-audiofree/unified.css",
        "blob": "edde90c23160b6a98ac1dfaea4308d5ce109bc31"
      },
      {
        "path": "prototype/common-engine-v2-audiofree/quest-v2.browser.js",
        "blob": "93e97afda0382f933e238c1de4e89d57760a375d"
      },
      {
        "path": "prototype/common-engine-v2-audiofree/runner.cjs",
        "blob": "94b4d0411e7a57230db717d1a701aaa77c8cc198"
      },
      {
        "path": "prototype/common-engine-v2-audiofree/communication.cjs",
        "blob": "4ded5c9cbac28f4eefb5fc124bfa21728ecf0a41"
      },
      {
        "path": "prototype/common-engine-v2-audiofree/speech-browser.cjs",
        "blob": "3941837773770cc0dd20cb3df2a0e711d2a873d8"
      }
    ]
  },
  "story": {
    "id": "S008",
    "scenes": 16,
    "source": [
      {
        "path": "prototype/common-engine-v2-audiofree/stories/S008/story.json",
        "blob": "4b4bc1373dca987f3d2f9ed0de2db26d1b1207dc"
      },
      {
        "path": "prototype/common-engine-v2-audiofree/stories/S008/approved-q6-q8.json",
        "blob": "452c4a3626e5d3521ace2d2e41a578c0105fa6dc"
      },
      {
        "path": "prototype/common-engine-v2-audiofree/stories/S008/qa-corpus.json",
        "blob": "410759d9b8335287ce822d6beb7c2d87dc313168"
      }
    ],
    "communicationCount": 10,
    "approvedModels": {
      "Q6": "Are you the dream monster?",
      "Q7": "Can our dreams come true?",
      "Q8": "We are very happy, too."
    }
  },
  "graphics": {
    "count": 19,
    "width": 1560,
    "height": 720,
    "files": [
      {
        "path": "images/008/s008_g01.png",
        "blob": "849ca0e136fb823997b43c1a5232b6037cff24d6"
      },
      {
        "path": "images/008/s008_g02.png",
        "blob": "5d353347537586674e15908c3c0da865fe0482c5"
      },
      {
        "path": "images/008/s008_g03.png",
        "blob": "e4020fc9a02887d6a62332d435c3fa2ed40b4c25"
      },
      {
        "path": "images/008/s008_g04.png",
        "blob": "ec7891f0b1b2b432daae6cb405157217dd4986ff"
      },
      {
        "path": "images/008/s008_g05.png",
        "blob": "0cafe501870dd3ccf0a930c9dccbf1de4375df69"
      },
      {
        "path": "images/008/s008_g06.png",
        "blob": "6127d9c34e2cae5d53dc40206a715d78ca702401"
      },
      {
        "path": "images/008/s008_g07.png",
        "blob": "74e6f2e8ccd0cfe98080c423e76d0f1c98b9a787"
      },
      {
        "path": "images/008/s008_g08.png",
        "blob": "47c3c2f4d5d5a04799e40818ec6028b0e28687e7"
      },
      {
        "path": "images/008/s008_g09.png",
        "blob": "331540912951e902ab6d20457b298deca63c7837"
      },
      {
        "path": "images/008/s008_g10.png",
        "blob": "0f55ea1f7842df41813ceae5ccefdc07e3db1aa8"
      },
      {
        "path": "images/008/s008_g11.png",
        "blob": "2f63cfd6fb2bec9d691d8e780433778f04e3c3a4"
      },
      {
        "path": "images/008/s008_g12.png",
        "blob": "49c5bc6b469d07583d4e1ae35efcc84fa2dab534"
      },
      {
        "path": "images/008/s008_g13.png",
        "blob": "0ff66f79c7fae30d6579abffe570de956fa0bb0f"
      },
      {
        "path": "images/008/s008_g14.png",
        "blob": "1e7c203a9838b2282071fdab6dbfae72ca36de99"
      },
      {
        "path": "images/008/s008_g15.png",
        "blob": "8c01a76211b05b236634c7e2659cc0ced1e5eca1"
      },
      {
        "path": "images/008/s008_g16.png",
        "blob": "56b765d8aa7fbd9c32b8b25f0ffebb37d6c5e0a8"
      },
      {
        "path": "images/008/s008_g17.png",
        "blob": "f52899c7f73c7bfa1566807691d8ddada67129a3"
      },
      {
        "path": "images/008/s008_g18.png",
        "blob": "1035078e6d41dbcd86cdcc0d54fb73cf367a3e95"
      },
      {
        "path": "images/008/s008_g19.png",
        "blob": "d23b53e8f4577c478cf0cc1834d88e17fcbbe8a3"
      }
    ]
  },
  "activeTask": {
    "type": "PLATFORM_PERCENTAGE_ONLY",
    "base": "03b1f23f0f3cceb24a6fd15478a859e7e559a5c8",
    "allowedProductFiles": [
      "prototype/common-engine-v2-audiofree/unified.css"
    ],
    "otherChanges": "PM explicit authorization required for test or release metadata changes; no Story changes",
    "storyTask": "WAITING_FOR_FIXED_PLATFORM_SHA"
  },
  "delivery": {
    "currentCandidate": "https://rawcdn.githack.com/kwgkw452-collab/Quest/03b1f23f0f3cceb24a6fd15478a859e7e559a5c8/prototype/common-engine-v2-audiofree/unified.html?story=S008",
    "productionMerge": false
  },
  "gates": {
    "existingLock": "candidate diagnostic PASS",
    "overallCI": "FAIL",
    "independentQA": "PENDING",
    "iphone": "PENDING",
    "requiredCheckOnActualStoryBranch": "NOT_VERIFIED",
    "codeowners": "NOT_CONFIGURED_BY_PM",
    "physicalSeparation": "NOT_IMPLEMENTED"
  }
}
```
