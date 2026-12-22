-- アプリ名を HITOTOKI から COFFEE ROADS に変更したため、本文などに含まれる旧名を置き換える。
-- 何度実行しても同じ結果になる(旧名がなければ何も変わらない)。
update public.coffee_articles
  set body = replace(body, 'HITOTOKI', 'COFFEE ROADS')
  where body like '%HITOTOKI%';

update public.coffee_lessons
  set body = replace(body, 'HITOTOKI', 'COFFEE ROADS')
  where body like '%HITOTOKI%';

update public.cafes
  set source_name = replace(source_name, 'HITOTOKI', 'COFFEE ROADS')
  where source_name like '%HITOTOKI%';
