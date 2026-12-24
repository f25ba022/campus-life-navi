"""
統計データのビジネスロジックを担当
"""
import time

from repositories.stats_repository import StatsRepository

class StatsService:
    """統計データのビジネスロジック"""

    def __init__(self):
        self.repository = StatsRepository()
        self.cache = {}
        self.cache_timeout = 300

    def _get_cache(self, key):
        """有効期限内のキャッシュデータを取得"""
        if key in self.cache:
            cached_data, cached_time = self.cache[key]
            if time.time() - cached_time < self.cache_timeout:
                return cached_data
            del self.cache[key]
        return None

    def _set_cache(self, key, data):
        """キャッシュデータと取得時刻を保存"""
        self.cache[key] = (data, time.time())

    def get_summary(self):
        """基本統計情報を取得"""
        cached = self._get_cache('summary')
        if cached is not None:
            return cached

        summary = self.repository.fetch_summary()
        if not summary:
            # データ取得失敗時のデフォルト値
            summary = {
                'total_spots': 0,
                'total_reviews': 0,
                'total_users': 0,
                'total_events': 0,
                'avg_rating_overall': 0
            }
        elif summary['avg_rating_overall'] is not None:
            summary['avg_rating_overall'] = round(summary['avg_rating_overall'], 1)

        self._set_cache('summary', summary)
        return summary

    def get_spots_by_area(self, area_filter=None):
        """棟別施設数を取得"""
        cache_key = f'spots_by_area:{area_filter or "all"}'
        cached = self._get_cache(cache_key)
        if cached is not None:
            return cached

        areas = self.repository.fetch_spots_by_area(area_filter)
        if not areas:
            result = []
        else:
            result = areas

        self._set_cache(cache_key, result)
        return result

    def get_events_by_month(self):
        """月別行事数を取得（全12ヶ月分、データがない月は0件として返す）"""
        cached = self._get_cache('events_by_month')
        if cached is not None:
            return cached

        months = self.repository.fetch_events_by_month()

        # 全12ヶ月のデータを準備（データがない月は0件）
        result = []
        month_dict = {month['month']: month['count'] for month in months}

        month_names = ['January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December']

        for month_num in range(1, 13):
            result.append({
                'month': month_num,
                'month_name': month_names[month_num - 1],
                'count': month_dict.get(month_num, 0)
            })

        self._set_cache('events_by_month', result)
        return result

    def get_top_spots(self, limit=5):
        """人気施設ランキングを取得"""
        try:
            limit = int(limit)
            if limit < 1:
                limit = 5
            if limit > 20:
                limit = 20
        except (ValueError, TypeError):
            limit = 5

        cache_key = f'top_spots:{limit}'
        cached = self._get_cache(cache_key)
        if cached is not None:
            return cached

        spots = self.repository.fetch_top_spots(limit)
        if not spots:
            result = []
        else:
            result = spots

        # 評価を小数点1桁に丸める
        for spot in result:
            if spot.get('avg_rating') is not None:
                spot['avg_rating'] = round(spot['avg_rating'], 1)

        self._set_cache(cache_key, result)
        return result
