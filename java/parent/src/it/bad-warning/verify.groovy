// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('found raw type')
assert log.contains('warnings found and -Werror specified')
