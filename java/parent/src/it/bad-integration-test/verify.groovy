// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('FeeIT.check')
assert log.contains('maven-failsafe-plugin')
