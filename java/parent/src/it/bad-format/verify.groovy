// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('The following files had format violations')
