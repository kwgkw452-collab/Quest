# Mistfang V4

This entry uses PR #61's unchanged stylesheet, stage/dialogue DOM, story runner,
normalizer and speech recognizer. The only local CSS reserves the bottom 108px
for dialogue and fits the entire battle image in the remaining space. This
leaves side margins on the original stage format. The original image bytes are
unchanged. Status, recognition feedback and score use the existing status row
outside the game stage.

Use Chrome with HTTPS or localhost. The Mistfang-only save uses localStorage
and Chrome's same-origin Web Locks. Each write reads the latest save inside
the lock, so late or duplicate answers cannot advance the stage twice or roll
it back. Tabs on a different origin or browser profile do not share saves.
Mistfang does not write to the S008 save. The final link opens fixed PR #75
commit c264d7e9b49c2e1ac21c300ba4b9f40021502bec.

Vocabulary and image source is PR #50 commit
a04c4e7768e62d633bc813bab12535b74d896ced. The complete original 34-item
list is preserved. “weather” is the category name and does not count.
The remaining entries have a weather sense, including “fine” and “clear”.

Original image SHA-256

```text
06d214a90bb7eb21f89a731358c1ddf1f6a6d872c699f045ed05756f4ef970c7  assets/mistfang_stage_0.png
c8fe99cde881338568a2e4150295ae7892dee985ce72c66b945bcd433d5d60e7  assets/mistfang_stage_1.png
f5a66ab919fc725b3ae5afecef87881c5570082c02704f3f9658f9f645664f40  assets/mistfang_stage_2.png
e517870f5607de34c3a892f72fd7aa079f16b55b1d7be482134e3abf933abf6c  assets/mistfang_stage_3.png
```
