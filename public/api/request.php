<?php
// Приёмник заявок с сайта FortLite Capital.
// Принимает JSON, проверяет поля и отправляет письмо на почту компании.
// Документы и паспортные данные не принимает: до внесения в реестр Банка России это запрещено.

declare(strict_types=1);

const RECIPIENT = 'info@fortlitecapital.ru';
const SENDER = 'no-reply@fortlite.bashbtc.pro';
const RATE_LIMIT = 5;          // заявок
const RATE_WINDOW = 3600;      // за час с одного IP

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function reply(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(405, ['ok' => false, 'error' => 'Метод не поддерживается.']);

$raw = file_get_contents('php://input', false, null, 0, 20000);
$data = json_decode($raw ?: '', true);
if (!is_array($data)) reply(400, ['ok' => false, 'error' => 'Некорректный запрос.']);

// Ловушка для ботов: скрытое поле должно остаться пустым
if (!empty($data['website'])) reply(200, ['ok' => true, 'id' => 'FL-' . date('ymd') . '-0000']);

// Ограничение частоты без хранения персональных данных: только хеш IP и время
$ipHash = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . date('Y-m-d'));
$rateFile = sys_get_temp_dir() . '/fortlite_rate_' . substr($ipHash, 0, 32);
$now = time();
$hits = [];
if (is_file($rateFile)) {
    $hits = array_filter(array_map('intval', explode(',', (string)file_get_contents($rateFile))), fn($t) => $t > $now - RATE_WINDOW);
}
if (count($hits) >= RATE_LIMIT) reply(429, ['ok' => false, 'error' => 'Слишком много заявок. Попробуйте позже или позвоните нам.']);

function field(array $d, string $key, int $max = 200): string {
    $v = isset($d[$key]) && is_scalar($d[$key]) ? trim((string)$d[$key]) : '';
    $v = preg_replace('/[\x00-\x1F\x7F]/u', ' ', $v) ?? '';
    return mb_substr($v, 0, $max);
}

$types = ['person' => 'Физическое лицо', 'ip' => 'Индивидуальный предприниматель', 'company' => 'Юридическое лицо'];
$type = field($data, 'clientType', 20);
if (!isset($types[$type])) reply(400, ['ok' => false, 'error' => 'Выберите тип клиента.']);

$direction = field($data, 'direction', 20);
if (!in_array($direction, ['buy', 'sell'], true)) reply(400, ['ok' => false, 'error' => 'Выберите направление сделки.']);
$asset = field($data, 'asset', 10);
if (!in_array($asset, ['USDT', 'BTC', 'ETH'], true)) reply(400, ['ok' => false, 'error' => 'Выберите цифровую валюту.']);

$amount = (float)str_replace([' ', ','], ['', '.'], field($data, 'amount', 20));
if ($amount < 50000 || $amount > 10000000000) reply(400, ['ok' => false, 'error' => 'Укажите сумму от 50 000 ₽.']);

$phone = field($data, 'phone', 32);
if (strlen(preg_replace('/\D/', '', $phone)) < 10) reply(400, ['ok' => false, 'error' => 'Укажите телефон.']);
$email = field($data, 'email', 120);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) reply(400, ['ok' => false, 'error' => 'Укажите корректный e-mail.']);
if (empty($data['consent'])) reply(400, ['ok' => false, 'error' => 'Нужно согласие на обработку персональных данных.']);

$name = field($data, 'name', 120);
$company = field($data, 'company', 200);
$inn = preg_replace('/\D/', '', field($data, 'inn', 12)) ?? '';
if ($type === 'company' && ($company === '' || strlen($inn) !== 10)) reply(400, ['ok' => false, 'error' => 'Укажите наименование и ИНН организации.']);
if ($type === 'ip' && strlen($inn) !== 12) reply(400, ['ok' => false, 'error' => 'Укажите ИНН индивидуального предпринимателя.']);
if ($name === '') reply(400, ['ok' => false, 'error' => 'Укажите ФИО.']);

$id = 'FL-' . date('ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));
$lines = [
    "Заявка {$id} с сайта FortLite Capital",
    'Получена: ' . date('d.m.Y H:i') . ' (время сервера)',
    '',
    'Клиент: ' . $types[$type],
    $type === 'company' ? "Организация: {$company}" : null,
    $type !== 'person' ? "ИНН: {$inn}" : null,
    ($type === 'company' ? 'Контактное лицо: ' : 'ФИО: ') . $name,
    $type === 'company' ? 'Должность: ' . field($data, 'position', 120) : null,
    '',
    'Направление: ' . ($direction === 'buy' ? 'покупка цифровой валюты клиентом' : 'продажа цифровой валюты клиентом'),
    "Цифровая валюта: {$asset}",
    'Сеть: ' . (field($data, 'network', 30) ?: 'уточнить'),
    'Сумма: ' . number_format($amount, 2, ',', ' ') . ' ₽',
    'Периодичность: ' . (field($data, 'frequency', 40) ?: 'не указана'),
    'Цель: ' . (field($data, 'purpose', 80) ?: 'не указана'),
    $type === 'person' && $direction === 'buy' ? 'Квалифицированный инвестор: ' . (field($data, 'qualified', 20) ?: 'не указано') : null,
    '',
    "Телефон: {$phone}",
    "E-mail: {$email}",
    'Удобный способ связи: ' . (field($data, 'contactWay', 40) ?: 'не указан'),
    field($data, 'telegram', 40) !== '' ? 'Telegram: ' . field($data, 'telegram', 40) : null,
    field($data, 'wallet', 120) !== '' ? 'Адрес кошелька: ' . field($data, 'wallet', 120) : null,
    'Комментарий: ' . (field($data, 'comment', 1000) ?: '—'),
    '',
    'Согласие на обработку персональных данных: получено (форма заявки на сайте).',
];
$body = implode("\n", array_filter($lines, fn($l) => $l !== null));

$subject = '=?UTF-8?B?' . base64_encode("Заявка {$id}: " . $types[$type] . ', ' . $asset) . '?=';
$headers = implode("\r\n", [
    'From: FortLite Capital <' . SENDER . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
]);

if (!mail(RECIPIENT, $subject, $body, $headers, '-f' . SENDER)) {
    reply(502, ['ok' => false, 'error' => 'Не удалось отправить заявку. Позвоните нам или напишите на почту.']);
}

$hits[] = $now;
@file_put_contents($rateFile, implode(',', $hits), LOCK_EX);
reply(200, ['ok' => true, 'id' => $id]);
