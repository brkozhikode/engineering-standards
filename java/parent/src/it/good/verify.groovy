def log = new File(basedir, 'build.log').text
assert log.contains('in io.github.brkozhikode.standards.StandardsArchitectureTest')
assert log.contains('in sample.domain.FeeTest')
assert log.contains('in sample.domain.FeeIT')
assert log.contains('All coverage checks have been met.')
assert !log.contains('FeeOracleIT')
