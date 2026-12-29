// Armor Corrosion Automation v1.0.0
// Foundry v14 / dnd5e 6.1.2. GM-only; no world-specific macro dependency.
const MODULE = 'armor-corrosion-automation';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
Hooks.once('ready', () => {
  if (!game.user.isGM) return;
  const processed = new Set();
  Hooks.on('dnd5e.applyDamage', async (actor, amount, options = {}) => {
    const msg = options.originatingMessage;
    if (!actor || !msg || !(amount > 0)) return;
    const activity = msg.system?.activity;
    const item = msg.system?.item;
    // Opt in by tagging the attack item's description with [armor-corrosion].
    // Resolve the source item from the message UUID; never infer it from current targeting.
    const source = item?.uuid ? await fromUuid(item.uuid).catch(() => null) : null;
    if (!source || !source.system?.description?.value?.includes('[armor-corrosion]')) return;
    if (activity?.id !== msg.system?.activity?.id || !item?.id) return;
    const key = `${msg.id}:${actor.uuid}`;

    // Prevent duplicates during the current session.
    if (processed.has(key)) return;

    // Check previously processed messages saved on the actor.
    const history = actor.getFlag(
      MODULE,
      "processedDamageMessages"
    ) ?? [];

    if (history.includes(msg.id)) {
      console.log(
        `${MODULE}: Duplicate corrosion prevented`,
        { target: actor.name, messageId: msg.id }
      );
      return;
    }

    // Prevent concurrent processing of this message.
    processed.add(key);
    const armorItems = actor.items.filter(i => i.type === 'equipment' && i.system.equipped &&
      ['light','medium','heavy'].includes(i.system.type?.value) &&
      ![...(i.system.properties ?? [])].includes('mgc') &&
      !i.getFlag('world','corrosionDestroyed'));
    if (armorItems.length !== 1) {
      ui.notifications.warn(`${MODULE}: Expected exactly one eligible equipped nonmagical armor item on ${actor.name}.`);
      return;
    }
    const armor = armorItems[0];
    const originalAC = Number(armor.getFlag('world','originalArmorAC') ?? armor.system.armor.value);
    const penalty = Number(armor.getFlag('world','corrosionPenalty') ?? 0);
    if (!Number.isFinite(originalAC) || !Number.isInteger(penalty) || penalty < 0 ||
        originalAC - penalty !== armor.system.armor.value) {
      ui.notifications.error(`${MODULE}: Armor data mismatch; no changes made.`);
      return;
    }
    const newPenalty = penalty + 1;
    const newAC = originalAC - newPenalty;
    const destroyed = newAC <= 10;
    const confirmed = await Dialog.confirm({
      title: 'Acid Armor Corrosion',
      content: `<p>Target: ${escape(actor.name)}</p><p>Armor: ${escape(armor.name)}</p><p>Current AC: ${armor.system.armor.value}</p><p>New AC: ${newAC}</p><p>${destroyed ? 'Armor will be destroyed.' : 'Armor will remain equipped.'}</p>`
    });
    if (!confirmed) {
      processed.delete(key);
      return;
    }
    await armor.update({
      'name': destroyed && !armor.name.endsWith(' [DESTROYED]')
        ? armor.name + ' [DESTROYED]'
        : armor.name,
      'system.armor.value': newAC,
      'system.equipped': !destroyed,
      'flags.world.originalArmorAC': originalAC,
      'flags.world.corrosionPenalty': newPenalty,
      'flags.world.corrosionDestroyed': destroyed
    });
// Save successful corrosion to the damaged actor.
    const updatedHistory = [
      ...new Set([...history, msg.id])
    ];

    await actor.setFlag(
      MODULE,
      "processedDamageMessages",
      updatedHistory
    );
    ui.notifications.info(destroyed ? `${armor.name} destroyed by acid!` : `${armor.name} corroded to AC ${newAC}`);
    console.log(`${MODULE}: Corrosion processed`, {target:actor.name, messageId:msg.id, armorAC:newAC});
  });
  console.log(`${MODULE}: Post-Apply hook registered`);
});
