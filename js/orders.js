// Лабораторная работа 9. Хайваз Никита, группа 251-353
// Страница "Заказы": список заказов, просмотр, изменение и удаление

const ORDERS_URL = API_BASE + '/labs/api/orders';

const CATEGORY_TITLES = {
    soup: 'Суп',
    main_course: 'Главное блюдо',
    salad: 'Салат или стартер',
    drink: 'Напиток',
    dessert: 'Десерт'
};

const ASAP_TEXT = 'Как можно скорее (с 7:00 до 23:00)';

let orders = [];

// ---------- Работа с сервером ----------

// Общая функция запроса к API заказов: добавляет ключ и проверяет ответ
async function ordersRequest(path, options = {}) {
    const response = await fetch(ORDERS_URL + path + '?api_key=' + API_KEY, options);
    let result = null;
    try {
        result = await response.json();
    } catch (error) {
        result = null;
    }
    if (!response.ok || (result && result.error)) {
        throw new Error((result && result.error) || 'Ошибка сервера: ' + response.status);
    }
    return result;
}

async function loadOrders() {
    try {
        orders = await ordersRequest('');
        // Сначала новые заказы
        orders.sort((a, b) => b.created_at.localeCompare(a.created_at));
    } catch (error) {
        orders = [];
        showNotification('Не удалось загрузить заказы. ' + error.message);
    }
    renderOrders();
}

// ---------- Данные заказа ----------

function findDish(id) {
    return dishes.find((dish) => dish.id === id);
}

// Блюда заказа по категориям: [{ category, dish }]
function getOrderDishes(order) {
    const list = [];
    for (const category in CATEGORY_TITLES) {
        const dish = findDish(order[category + '_id']);
        if (dish) {
            list.push({ category: category, dish: dish });
        }
    }
    return list;
}

function getOrderPrice(order) {
    return getOrderDishes(order).reduce((sum, item) => sum + item.dish.price, 0);
}

// Сервер хранит время в UTC, показываем в местном времени
function formatDate(value) {
    const date = new Date(value.replace(' ', 'T') + 'Z');
    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatDeliveryTime(order) {
    if (order.delivery_type === 'by_time' && order.delivery_time) {
        return order.delivery_time.slice(0, 5);
    }
    return ASAP_TEXT;
}

// ---------- Список заказов ----------

function createActionButton(text, title, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'order-action';
    button.textContent = text;
    button.title = title;
    button.setAttribute('aria-label', title);
    button.addEventListener('click', onClick);
    return button;
}

function createOrderRow(order, index) {
    const row = document.createElement('tr');
    const names = getOrderDishes(order).map((item) => item.dish.name).join(', ');
    const cells = [
        index + 1,
        formatDate(order.created_at),
        names,
        getOrderPrice(order) + ' ₽',
        formatDeliveryTime(order)
    ];
    cells.forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
    });

    const actions = document.createElement('td');
    actions.className = 'order-actions';
    actions.append(
        createActionButton('Подробнее', 'Подробнее', () => openViewModal(order)),
        createActionButton('Изменить', 'Редактирование', () => openEditModal(order)),
        createActionButton('Удалить', 'Удаление', () => openDeleteModal(order))
    );
    row.append(actions);
    return row;
}

function renderOrders() {
    const list = document.getElementById('orders-list');
    list.replaceChildren();
    orders.forEach((order, index) => {
        list.append(createOrderRow(order, index));
    });
    const hasOrders = orders.length > 0;
    document.getElementById('orders-empty').style.display = hasOrders ? 'none' : 'block';
    document.getElementById('orders-table').style.display = hasOrders ? 'table' : 'none';
}

// ---------- Модальное окно ----------

function closeModal() {
    const modal = document.querySelector('.modal');
    if (modal) {
        modal.remove();
    }
}

// title - заголовок, content - содержимое, buttons - кнопки внизу
function openModal(title, content, buttons) {
    closeModal();

    const overlay = document.createElement('div');
    overlay.className = 'modal';

    const box = document.createElement('div');
    box.className = 'modal-box';

    const header = document.createElement('div');
    header.className = 'modal-header';
    const heading = document.createElement('h2');
    heading.textContent = title;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'modal-close';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Закрыть');
    close.addEventListener('click', closeModal);
    header.append(heading, close);

    const footer = document.createElement('div');
    footer.className = 'modal-footer';
    buttons.forEach((item) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = item.text;
        button.className = item.primary ? 'modal-button primary' : 'modal-button';
        button.addEventListener('click', item.onClick);
        footer.append(button);
    });

    box.append(header, content, footer);
    overlay.append(box);
    document.body.append(overlay);
}

// Строка "название - значение" для окна просмотра
function createInfoRow(label, value) {
    const row = document.createElement('div');
    row.className = 'modal-row';
    const name = document.createElement('span');
    name.className = 'modal-label';
    name.textContent = label;
    const text = document.createElement('span');
    text.textContent = value;
    row.append(name, text);
    return row;
}

function createInfoTitle(text) {
    const title = document.createElement('h3');
    title.className = 'modal-subtitle';
    title.textContent = text;
    return title;
}

// ---------- Подробнее ----------

function openViewModal(order) {
    const content = document.createElement('div');
    content.className = 'modal-content';

    content.append(
        createInfoRow('Дата оформления', formatDate(order.created_at)),
        createInfoTitle('Доставка'),
        createInfoRow('Имя получателя', order.full_name),
        createInfoRow('Адрес доставки', order.delivery_address),
        createInfoRow('Время доставки', formatDeliveryTime(order)),
        createInfoRow('Телефон', order.phone),
        createInfoRow('Email', order.email),
        createInfoTitle('Комментарий'),
        createInfoRow('', order.comment || 'Нет комментария'),
        createInfoTitle('Состав заказа')
    );
    getOrderDishes(order).forEach((item) => {
        content.append(createInfoRow(CATEGORY_TITLES[item.category], item.dish.name + ' (' + item.dish.price + ' ₽)'));
    });
    content.append(createInfoRow('Стоимость', getOrderPrice(order) + ' ₽'));

    openModal('Просмотр заказа', content, [
        { text: 'Ок', primary: true, onClick: closeModal }
    ]);
}

// ---------- Редактирование ----------

function createField(labelText, name, type, value) {
    const wrapper = document.createElement('div');
    wrapper.className = 'modal-field';
    const label = document.createElement('label');
    label.htmlFor = 'edit-' + name;
    label.textContent = labelText;
    const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') {
        input.type = type;
    }
    input.id = 'edit-' + name;
    input.name = name;
    input.value = value || '';
    wrapper.append(label, input);
    return { wrapper: wrapper, input: input };
}

function createRadio(id, value, text, checked) {
    const row = document.createElement('div');
    row.className = 'radio-row';
    const input = document.createElement('input');
    input.type = 'radio';
    input.id = id;
    input.name = 'delivery_type';
    input.value = value;
    input.checked = checked;
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = text;
    row.append(input, label);
    return row;
}

function openEditModal(order) {
    const form = document.createElement('form');
    form.className = 'modal-content';

    form.append(createInfoRow('Дата оформления', formatDate(order.created_at)));

    const name = createField('Имя получателя', 'full_name', 'text', order.full_name);
    const address = createField('Адрес доставки', 'delivery_address', 'text', order.delivery_address);
    const phone = createField('Телефон', 'phone', 'tel', order.phone);
    const email = createField('Email', 'email', 'email', order.email);
    [name, address, phone, email].forEach((field) => {
        field.input.required = true;
    });

    const fieldset = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = 'Тип доставки';
    const isByTime = order.delivery_type === 'by_time';
    fieldset.append(
        legend,
        createRadio('edit-now', 'now', 'Как можно скорее', !isByTime),
        createRadio('edit-by-time', 'by_time', 'К указанному времени', isByTime)
    );

    const time = createField('Время доставки', 'delivery_time', 'time', order.delivery_time ? order.delivery_time.slice(0, 5) : '');
    time.input.min = '07:00';
    time.input.max = '23:00';
    time.input.step = '300';
    time.input.required = isByTime;
    fieldset.addEventListener('change', () => {
        time.input.required = form.delivery_type.value === 'by_time';
    });

    const comment = createField('Комментарий', 'comment', 'textarea', order.comment);

    form.append(name.wrapper, address.wrapper, fieldset, time.wrapper, phone.wrapper, email.wrapper, comment.wrapper);

    form.append(createInfoTitle('Состав заказа'));
    getOrderDishes(order).forEach((item) => {
        form.append(createInfoRow(CATEGORY_TITLES[item.category], item.dish.name + ' (' + item.dish.price + ' ₽)'));
    });
    form.append(createInfoRow('Стоимость', getOrderPrice(order) + ' ₽'));

    openModal('Редактирование заказа', form, [
        { text: 'Отмена', onClick: closeModal },
        { text: 'Сохранить', primary: true, onClick: () => saveOrder(order, form) }
    ]);
}

async function saveOrder(order, form) {
    // Проверка обязательных полей формы
    if (!form.reportValidity()) {
        return;
    }

    const changes = {
        full_name: form.full_name.value,
        email: form.email.value,
        phone: form.phone.value,
        delivery_address: form.delivery_address.value,
        delivery_type: form.delivery_type.value,
        comment: form.comment.value
    };
    if (changes.delivery_type === 'by_time') {
        changes.delivery_time = form.delivery_time.value;
    }

    try {
        await ordersRequest('/' + order.id, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(changes)
        });
        closeModal();
        showNotification('Заказ успешно изменён');
        await loadOrders();
    } catch (error) {
        showNotification('Не удалось изменить заказ. ' + error.message);
    }
}

// ---------- Удаление ----------

function openDeleteModal(order) {
    const content = document.createElement('p');
    content.className = 'modal-content';
    content.textContent = 'Вы уверены, что хотите удалить заказ?';

    openModal('Удаление заказа', content, [
        { text: 'Отмена', onClick: closeModal },
        { text: 'Да', primary: true, onClick: () => deleteOrder(order) }
    ]);
}

async function deleteOrder(order) {
    try {
        await ordersRequest('/' + order.id, { method: 'DELETE' });
        closeModal();
        showNotification('Заказ успешно удалён');
        await loadOrders();
    } catch (error) {
        showNotification('Не удалось удалить заказ. ' + error.message);
    }
}

// ---------- Запуск ----------

async function initOrdersPage() {
    await loadDishes();
    await loadOrders();
}

document.addEventListener('DOMContentLoaded', initOrdersPage);
