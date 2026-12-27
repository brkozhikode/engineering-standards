// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('is below threshold of 80')
