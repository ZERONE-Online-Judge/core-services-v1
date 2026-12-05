import importlib.util
from pathlib import Path
import unittest

spec=importlib.util.spec_from_file_location('catalog',Path(__file__).resolve().parents[1]/'generated/catalog.py')
catalog=importlib.util.module_from_spec(spec)
spec.loader.exec_module(catalog)

class CatalogContract(unittest.TestCase):
    def test_catalog_identity_is_required_before_execution(self):
        for language in catalog.ACTIVE_LANGUAGES:
            assignment=catalog.assignment_profile(language)
            self.assertEqual(catalog.assert_assignment_profile(assignment,language)['id'],language)
            for key in ('catalog_id','catalog_digest','runtime_profile_id'):
                changed={**assignment,key:'legacy'}
                with self.assertRaises(ValueError):catalog.assert_assignment_profile(changed,language)
        for role in ('editor-runtime-v2','editor-renderer-v2'):
            catalog.assert_assignment_profile(catalog.bundle_profile(role))
        with self.assertRaises(ValueError):catalog.assert_assignment_profile(catalog.assignment_profile())

    def test_language_standards_are_separate_profiles(self):
        self.assertEqual(len(set(catalog.ACTIVE_LANGUAGES)),22)
        for language,standard in [('c99','gnu99'),('c11','gnu11'),('c17','gnu17'),('cpp14','gnu++14'),('cpp17','gnu++17'),('cpp20','gnu++20'),('cpp23','gnu++23')]:
            profile=catalog.profile_for_language(language)
            for flag in ('-std='+standard,'-O2','-Wall','-lm','-static','-DONLINE_JUDGE','-DBOJ'):
                self.assertIn(flag,profile['compile'])
        self.assertNotEqual(catalog.PROFILES['java17']['run'][0],catalog.PROFILES['java21']['run'][0])
        self.assertNotEqual(catalog.PROFILES['kotlin']['run'][0],catalog.PROFILES['kotlin24']['run'][0])

    def test_configuration_migration_preserves_independent_options(self):
        self.assertEqual(catalog.migrate_languages(['c17','java17','python313','python3','python311']),['c17','java17','python313','python311'])
        explicit={'python3':{'time_limit_ms':111},'python311':{'time_limit_ms':222},'cpp14':{'disable_auto_adjustment':True}}
        self.assertEqual(catalog.migrate_limit_keys(explicit),{'python311':{'time_limit_ms':222},'cpp14':{'disable_auto_adjustment':True}})
        with self.assertRaises(ValueError):catalog.profile_for_language('python3')

    def test_boj_adjustments_and_explicit_overrides(self):
        cases={'cpp14':(1000,128),'python313':(5000,288),'pypy3':(5000,384),'java8':(3000,272),'kotlin24':(3000,272),'javascript':(5000,256),'typescript':(5000,256),'csharp':(3000,272),'go':(3000,640),'rust2024':(1000,144)}
        for language,(time,memory) in cases.items():
            self.assertEqual(catalog.effective_limits(1000,128,language),{'time_limit_ms':time,'memory_limit_mb':memory})
            self.assertEqual(catalog.effective_limits(1000,128,language,{'disable_auto_adjustment':True}),{'time_limit_ms':1000,'memory_limit_mb':128})
            self.assertEqual(catalog.effective_limits(1000,128,language,{'time_limit_ms':777,'memory_limit_mb':99}),{'time_limit_ms':777,'memory_limit_mb':99})

    def test_shell_is_not_a_runtime_command(self):
        for profile in catalog.PROFILES.values():
            self.assertIsInstance(profile['compile'],list)
            self.assertIsInstance(profile['run'],list)
            self.assertTrue(profile['run'])
            self.assertTrue(profile['sourceName'].startswith('Main.'))
            self.assertNotIn('sh',profile['compile'][:1])
            self.assertNotIn('sh',profile['run'][:1])

if __name__=='__main__':unittest.main()
