import unittest
from unittest.mock import patch
import sync_motor as sync

def product(i=1, title="【台南店】2024 YAMAHA FORCE 2.0 #1234", url="/products/force", **extra):
    return dict(id=i, title=title, url=url, handle="force", price=55000,
                compare_at_price=0, available=True, **extra)

class SyncTests(unittest.TestCase):
    def test_normal(self):
        v=sync.parse(product(), {})
        self.assertEqual(v["store"], "台南店")
        self.assertEqual(v["model"], "YAMAHA FORCE 2.0")
        self.assertEqual(v["price"], 55000)
    def test_store_variants(self):
        for title in ("[臺南店] 2024 YAMAHA FORCE #1234", "台南店 2024 YAMAHA FORCE #1234", "2024 YAMAHA FORCE #1234"):
            self.assertEqual(sync.parse(product(title=title), {}, {"台南店"})["store"], "台南店")
    def test_unknown_product(self):
        for title, stores in [("配件", {"台南店"}), ("2024 YAMAHA FORCE #1234", set()), ("【台南店】2024 #1234", {"台南店"})]:
            with self.assertRaises(RuntimeError):
                sync.parse(product(title=title), {}, stores)
    def test_conflict_or_bad_url(self):
        with self.assertRaises(RuntimeError):
            sync.parse(product(), {}, {"高雄店"})
        with self.assertRaises(RuntimeError):
            sync.parse(product(url="https://example.com/products/a"), {})
    def test_one_bad_product_isolated(self):
        items={i:product(i) for i in range(1,31)}
        items[31]=product(31,title="非車輛商品")
        with patch.object(sync,"update_catalog_details",side_effect=lambda v,p,b,w:v):
            vehicles,warnings=sync.build_catalog(items,{}, {},[])
        self.assertEqual(len(vehicles),30)
        self.assertEqual(warnings[0]["id"],31)
    def test_guard(self):
        rows=[{"source_product_id":i} for i in range(100)]
        with self.assertRaisesRegex(RuntimeError,"20%"):
            sync.check_safety(rows[:79],rows,100,[])
        with self.assertRaisesRegex(RuntimeError,"5%"):
            sync.check_safety(rows,rows,100,[{"id":i} for i in range(6)])
        sync.check_safety(rows[:80],rows,100,[{"id":1}])

if __name__ == "__main__":
    unittest.main()
