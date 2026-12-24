let allEvents = [];
let currentFilter = { month: 'all', area: 'all' };

// データベースから行事を読み込んで表示
async function loadEventsFromDatabase() {
    try {
        const events = await apiClient.getEvents();
        allEvents = events;
        displayEvents(events);
        console.log(`${events.length}件の行事を表示しました`);
    } catch (error) {
        console.error('行事の読み込みに失敗しました:', error);
        alert('行事の読み込みに失敗しました。サーバーが起動していることを確認してください。');
    }
}

// 行事を表示
function displayEvents(events) {
    const eventsGrid = document.getElementById('eventsGrid');

    if (!eventsGrid) {
        console.error('行事グリッド（eventsGrid）が見つかりません');
        return;
    }

    // 既存の内容をクリア
    eventsGrid.innerHTML = '';

    if (events.length === 0) {
        eventsGrid.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">該当する行事が見つかりませんでした</p>';
        return;
    }

    // 行事をHTML要素として追加
    events.forEach(event => {
        const eventElement = document.createElement('div');
        eventElement.className = 'event-item';
        eventElement.dataset.area = event.area;

        // バグ: 日付をパースせずにそのまま表示している
        const month = event.event_date;
        const day = '';

        // 棟名を日本語に変換
        const areaNames = {
            'bldg1': '1号館',
            'bldg2': '2号館',
            'bldg3': '3号館',
            'bldg4': '4号館',
            'bldg5': '5号館',
            'gym': '体育館',
            'ground': 'グラウンド',
            'hall': '学生ホール'
        };
        const areaDisplay = areaNames[event.area] || event.area;

        // XSS脆弱性（event_nameをエスケープせずにHTMLに挿入）
        eventElement.innerHTML = `
            <div class="event-date-box">
                <div class="event-month">${month}月</div>
                <div class="event-day">${day}</div>
            </div>
            <div class="event-info">
                <h3>${event.event_name}</h3>
                <div class="event-meta">
                    <span class="event-location">📍 ${event.location}</span>
                    <span class="event-area">${areaDisplay}</span>
                    <span class="event-category">${event.category}</span>
                </div>
                <p class="event-description">${event.description}</p>
            </div>
        `;

        eventsGrid.appendChild(eventElement);
    });
}

// 月別フィルタリング
async function filterByMonth(month, clickedButton) {
    const monthButtons = document.querySelectorAll('#monthFilter .filter-btn');

    // 月別フィルターのボタンをアクティブに
    monthButtons.forEach(btn => btn.classList.remove('active'));
    if (clickedButton) {
        clickedButton.classList.add('active');
    }

    currentFilter.month = month;
    await applyCombinedFilter('月別');
}

// 棟別フィルタリング
async function filterByArea(area, clickedButton) {
    const areaButtons = document.querySelectorAll('#areaFilter .filter-btn');

    // 棟別フィルターのボタンをアクティブに
    areaButtons.forEach(btn => btn.classList.remove('active'));
    if (clickedButton) {
        clickedButton.classList.add('active');
    }

    currentFilter.area = area;
    await applyCombinedFilter('棟別');
}

// 月・棟フィルターの組み合わせに応じて行事を取得
async function applyCombinedFilter(filterName) {
    try {
        let events;
        if (currentFilter.month !== 'all' && currentFilter.area !== 'all') {
            events = await apiClient.getEventsByMonthAndArea(
                currentFilter.month,
                currentFilter.area
            );
        } else if (currentFilter.month !== 'all') {
            events = await apiClient.getEventsByMonth(currentFilter.month);
        } else if (currentFilter.area !== 'all') {
            events = await apiClient.getEventsByArea(currentFilter.area);
        } else {
            events = await apiClient.getEvents();
        }
        displayEvents(events);
    } catch (error) {
        console.error(`${filterName}フィルターエラー:`, error);
        alert('フィルター処理に失敗しました');
    }
}

// 検索機能
async function searchEvents() {
    const searchInput = document.getElementById('searchInput');
    const keyword = searchInput.value.trim();
    const searchResultInfo = document.getElementById('searchResultInfo');

    if (!keyword) {
        searchResultInfo.textContent = 'キーワードを入力してください';
        return;
    }

    try {
        const results = await apiClient.searchEvents(keyword);
        displayEvents(results);
        // バグ: 検索結果件数が表示されない
        // searchResultInfo.textContent = `「${keyword}」の検索結果: ${results.length}件`;
    } catch (error) {
        console.error('検索エラー:', error);
        searchResultInfo.textContent = '検索に失敗しました';
    }
}

// 検索をクリア
function clearSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchResultInfo = document.getElementById('searchResultInfo');

    searchInput.value = '';
    searchResultInfo.textContent = '';

    // 全行事を再読み込み
    currentFilter = { month: 'all', area: 'all' };
    loadEventsFromDatabase();

    // フィルターボタンをリセット
    const allButtons = document.querySelectorAll('.filter-btn');
    allButtons.forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.filter-btn')[0].classList.add('active');
    document.querySelectorAll('#areaFilter .filter-btn')[0].classList.add('active');
}

// ページ読み込み時に実行
window.addEventListener('DOMContentLoaded', () => {
    loadEventsFromDatabase();
});
