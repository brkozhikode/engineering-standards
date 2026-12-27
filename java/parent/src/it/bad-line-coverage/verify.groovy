// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('lines covered ratio is')
assert log.contains('minimum is 0.80')
assert !log.contains('branches covered ratio is')
