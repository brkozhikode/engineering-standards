// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('branches covered ratio is 0.50, but expected minimum is 0.70')
assert !log.contains('lines covered ratio is')
