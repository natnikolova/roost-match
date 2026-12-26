# GLTA Tree and Roost Matching

Joins the trees surveyed on one project to the potential roost features recorded on them, for bat survey reporting under the BCT Bat Survey Guidelines.

## Language

### Survey

**GLTA**:
Ground Level Tree Assessment: a survey of trees from the ground for features bats could roost in.

**Tree**:
A single surveyed tree, recorded as one point in GIS.
_Avoid_: Tree point

**PRF**:
Potential Roost Feature: one feature on a Tree that bats could use, such as a knot-hole or a wound. A Tree can have many.
_Avoid_: Feature point, roost

**Feature Reference**:
The letter (a, b, c…) that identifies a PRF within its Tree. Unique within a Tree.
_Avoid_: FeatRef, feature letter

### Identity

**Tree ID**:
The label given to a Tree in the field. Only trusted when every Tree in the project has a unique, properly numbered one; otherwise it is TBC for all of them.
_Avoid_: TreeNo

**OBJECTID**:
The number GIS gives a Tree, used to trace it back to the source data and to order Trees whose Tree ID is TBC.

**Proposed Tree ID**:
A label (T01, T02…) calculated from position: strictly north to south, with west to east deciding between Trees at the same northing. TBC when the Tree has no usable position.

### Suitability

**Feature PRF**:
The suitability of one PRF, exactly as the surveyor recorded it in the field.
_Avoid_: GLTA roost suitability

**Indicative Tree PRF**:
The suitability of a whole Tree, taken from its highest-ranking Feature PRF in the order FAR, PRF, PRF-M, PRF-I.
_Avoid_: PRA roost potential, tree rating

**FAR**:
Further Assessment Required: the Tree or feature could not be fully assessed from the ground.

**PRF (undecided)**:
As a suitability value, a feature confirmed as a PRF but not yet classed as PRF-I or PRF-M.

**PRF-I**:
A PRF suitable for individual bats only.

**PRF-M**:
A PRF suitable for multiple bats.

### Location

**Easting / Northing**:
The British National Grid position recorded in the field. Takes precedence over X / Y.

**X / Y**:
A British National Grid position calculated after the survey. Used only when Easting / Northing is missing.

**Outside GB**:
A Tree whose recorded position falls outside Great Britain, usually through a recording fault. It stays in the project.

**OSGR**:
Ordnance Survey Grid Reference: a position written as two letters and ten digits, such as TQ1234567890.
_Avoid_: GridRef
