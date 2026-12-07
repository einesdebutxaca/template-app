import { createOperation, me, topic } from './__api.js';
import { ops } from './lib/logs.js';
import { reactive } from './lib/signalium.js';
import { drawWhenChanged, el } from './lib/ui.js';

const app = new Framework7({ el: '#app', theme: 'auto', darkMode: 'auto' });

const manifest = await (await fetch('manifest.json')).json();
document.title = manifest.name;
document.getElementById('title').textContent = manifest.name;

const myId = await me();
const items = await topic('items');
const itemOps = ops(items);

// ---- State, worked out from the whole log ----

// The rules let only an item's author edit or remove it, so every operation
// that reaches the log can be applied as it comes.
const shownItems = reactive(() => {
	const byHash = new Map();
	for (const op of itemOps()) {
		const { payload } = op;
		if (op.type === 'add-item') {
			byHash.set(op.hash, { hash: op.hash, author: op.author, text: payload.text.trim(), done: false });
		} else if (op.type === 'edit-item') {
			const item = byHash.get(payload.item);
			if (item) item.text = payload.text.trim();
		} else if (op.type === 'check-item') {
			const item = byHash.get(payload.item);
			if (item) item.done = payload.done;
		} else if (op.type === 'remove-item') {
			byHash.delete(payload.item);
		}
	}
	return [...byHash.values()].sort((a, b) => a.done - b.done);
});

// The app keeps no names: each person sets theirs, and the latest one counts.
const names = reactive(() => {
	const byAuthor = new Map();
	for (const op of itemOps()) {
		if (op.type === 'set-name') byAuthor.set(op.author, op.payload.name.trim());
	}
	return byAuthor;
});

function addedBy(item, nameMap) {
	if (item.author === myId) return 'Ho has afegit tu';
	return `Ho ha afegit ${nameMap.get(item.author) ?? 'algú'}`;
}

// ---- Writing ----

// The screen changes when the operation comes back through the log, not here.
async function write(opType, payload) {
	try {
		await createOperation(items, opType, payload);
		return true;
	} catch (error) {
		console.error(error);
		app.toast.show({ text: 'No s’ha pogut desar', closeTimeout: 2000 });
		return false;
	}
}

// ---- The list ----

function itemRow(item, nameMap) {
	const checkbox = el('input');
	checkbox.type = 'checkbox';
	checkbox.checked = item.done;
	checkbox.addEventListener('change', async () => {
		if (!(await write('check-item', { item: item.hash, done: checkbox.checked }))) {
			checkbox.checked = item.done;
		}
	});
	const row = el(
		'label',
		'item-checkbox item-checkbox-icon-start item-content',
		checkbox,
		el('i', 'icon icon-checkbox'),
		el(
			'div',
			'item-inner',
			el('div', 'item-title', item.text, el('div', 'item-footer', addedBy(item, nameMap))),
		),
	);
	if (item.author !== myId) return el('li', '', row);

	const edit = el('a', 'swipeout-close color-blue', 'Edita');
	edit.href = '#';
	edit.addEventListener('click', event => {
		event.preventDefault();
		openItemPopup(item);
	});
	const remove = el('a', 'swipeout-close color-red', 'Esborra');
	remove.href = '#';
	remove.addEventListener('click', event => {
		event.preventDefault();
		app.dialog.confirm(`Ningú més veurà «${item.text}».`, 'Esborrar-ho?', () =>
			write('remove-item', { item: item.hash }),
		);
	});
	return el('li', 'swipeout', el('div', 'swipeout-content', row), el('div', 'swipeout-actions-right', edit, remove));
}

drawWhenChanged(
	() => ({ shown: shownItems(), nameMap: names() }),
	({ shown, nameMap }) => {
		document.getElementById('items').replaceChildren(...shown.map(item => itemRow(item, nameMap)));
		document.getElementById('empty').hidden = shown.length > 0;
		document.getElementById('my-name').textContent = nameMap.get(myId) ?? '';
	},
);

// ---- Adding and editing ----

const itemPopup = app.popup.create({
	el: '#item-popup',
	on: { opened: () => itemText.focus() },
});
const itemText = document.getElementById('item-text');
let editing = null;

function openItemPopup(item) {
	editing = item;
	document.getElementById('item-popup-title').textContent = item ? 'Edita' : 'Afegeix';
	itemText.value = item ? item.text : '';
	itemPopup.open();
}

async function save() {
	const text = itemText.value.trim();
	if (text.length === 0) return;
	const saved = editing
		? await write('edit-item', { item: editing.hash, text })
		: await write('add-item', { text });
	if (saved) itemPopup.close();
}

document.getElementById('add-button').addEventListener('click', event => {
	event.preventDefault();
	openItemPopup(null);
});
document.getElementById('item-save').addEventListener('click', event => {
	event.preventDefault();
	save();
});
document.getElementById('item-form').addEventListener('submit', event => {
	event.preventDefault();
	save();
});

// ---- Your name ----

document.getElementById('name-link').addEventListener('click', event => {
	event.preventDefault();
	app.dialog.prompt(
		'Els altres veuran aquest nom al costat del que afegeixis.',
		'El teu nom',
		value => {
			const name = value.trim().slice(0, 40);
			if (name.length > 0) write('set-name', { name });
		},
		() => {},
		names().get(myId) ?? '',
	);
});
