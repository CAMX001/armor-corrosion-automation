# Armor Corrosion Automation v1.0.0

Foundry VTT v14, D&D 5e 6.1.2 (tested locally by the originating GM; this distributable variant has not yet been tested).

## Install
Extract the `armor-corrosion-automation` folder into Foundry User Data/Data/modules, restart Foundry, and enable in Manage Modules. Do not run the old world-specific corrosion hook/module simultaneously.

## Configure an attack
Add `[armor-corrosion]` to the **item description** of any attack that should corrode armor after damage is applied. For Black Pudding, add it to the Pseudopod item description. This is a deliberately opt-in trigger.

### Enabling Armor Corrosion

1. Open the creature's attack item.
2. Select the Description tab.
3. Add `[armor-corrosion]` to the item description.
4. Save the item.

Example using Black Pudding's Pseudopod:

![Pseudopod item description showing the armor-corrosion tag](images/corrosion-tag-example.png)

The module detects this tag and triggers armor
corrosion after damage is applied.

## Behavior
After the GM applies positive damage from a tagged item, a confirmation dialog offers to reduce one equipped nonmagical armor item's base AC by 1. Armor is unequipped at AC 10. Only one eligible armor item is supported. Processing is deduplicated per originating message and actor for the current session. Cancelling still marks that application as processed.

## Important limitations
- The GM must be the client applying damage.
- The source attack item must remain available so the module can
  identify attacks tagged with `[armor-corrosion]`.
- Successfully processed corrosion events are saved on the damaged
  actor, preventing duplicate corrosion even after Foundry restarts.
- Reapplying the same damage message may still cause additional HP
  damage. This module prevents duplicate armor corrosion only.
- This release has not been end-to-end tested. Test in a disposable world before enabling in a campaign.
